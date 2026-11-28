import crypto from 'node:crypto';
import axios, { AxiosInstance } from 'axios';
import { env } from '../../config/env.js';
import { GitHubAccountModel } from './account.model.js';
import { GitHubRepositoryModel } from './repository.model.js';
import { GitHubCommitModel } from './commit.model.js';
import { GitHubPullRequestModel } from './pullRequest.model.js';
import { GitHubReviewModel } from './review.model.js';
import { GitHubIssueModel } from './issue.model.js';
import { GitHubWebhookEventModel } from './webhookEvent.model.js';
import { ContributionRecordModel } from './contributionRecord.model.js';
import { ProjectModel } from '../projects/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { TaskModel } from '../tasks/model.js';
import { emitToProject } from '../../sockets/index.js';
import { logActivity } from '../analytics/activityLog.model.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../utils/errors.js';

function createGitHubClient(accessToken: string): AxiosInstance {
  return axios.create({
    baseURL: 'https://api.github.com',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    timeout: 15000,
  });
}

/**
 * Extracts CampusFlow task keys like CF-123 from branch names, commit messages, or PR bodies.
 */
export function extractTaskKey(text: string): string | null {
  const match = text.match(/\b([A-Z]{2,8}-\d+)\b/);
  return match ? match[1].toUpperCase() : null;
}

async function resolveTaskId(projectId: string, text: string) {
  const taskKey = extractTaskKey(text);
  if (!taskKey) return undefined;
  const task = await TaskModel.findOne({ projectId, taskKey }).select('_id').lean();
  return task?._id;
}

export function buildOAuthAuthorizeUrl(state: string): string {
  if (!env.GITHUB_CLIENT_ID) {
    throw new BadRequestError('GitHub OAuth is not configured on the server');
  }
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: env.GITHUB_CALLBACK_URL,
    scope: 'read:user user:email repo',
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function handleOAuthCallback(userId: string, code: string) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    throw new BadRequestError('GitHub OAuth credentials are not configured');
  }

  const tokenRes = await axios.post<{
    access_token?: string;
    scope?: string;
    error?: string;
  }>(
    'https://github.com/login/oauth/access_token',
    {
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: env.GITHUB_CALLBACK_URL,
    },
    { headers: { Accept: 'application/json' } },
  );

  const accessToken = tokenRes.data.access_token;
  if (!accessToken) {
    throw new UnauthorizedError(tokenRes.data.error ?? 'Failed to exchange GitHub OAuth code');
  }

  const gh = createGitHubClient(accessToken);
  const profileRes = await gh.get<{
    id: number;
    login: string;
    avatar_url: string;
    html_url: string;
  }>('/user');

  const account = await GitHubAccountModel.findOneAndUpdate(
    { userId },
    {
      userId,
      githubUserId: String(profileRes.data.id),
      username: profileRes.data.login,
      avatarUrl: profileRes.data.avatar_url,
      profileUrl: profileRes.data.html_url,
      accessToken,
      scopes: (tokenRes.data.scope ?? '').split(',').filter(Boolean),
      connectedAt: new Date(),
    },
    { upsert: true, new: true },
  );

  return {
    username: account.username,
    avatarUrl: account.avatarUrl,
    profileUrl: account.profileUrl,
    connectedAt: account.connectedAt,
  };
}

export async function getMyGitHubAccount(userId: string) {
  return GitHubAccountModel.findOne({ userId }).lean();
}

export async function disconnectGitHub(userId: string) {
  await GitHubAccountModel.findOneAndDelete({ userId });
  return { disconnected: true };
}

async function getUserAccessToken(userId: string): Promise<string> {
  const account = await GitHubAccountModel.findOne({ userId }).select('+accessToken');
  if (!account || !account.accessToken) {
    throw new BadRequestError('GitHub account not connected. Please connect GitHub first.');
  }
  return account.accessToken;
}

export async function listAccessibleRepositories(userId: string, page = 1, perPage = 30) {
  const token = await getUserAccessToken(userId);
  const gh = createGitHubClient(token);

  try {
    const res = await gh.get<
      Array<{
        id: number;
        name: string;
        full_name: string;
        owner: { login: string };
        description: string | null;
        private: boolean;
        default_branch: string;
        language: string | null;
        stargazers_count: number;
        forks_count: number;
        open_issues_count: number;
        updated_at: string;
      }>
    >('/user/repos', {
      params: { sort: 'updated', per_page: perPage, page, affiliation: 'owner,collaborator,organization_member' },
    });

    return res.data.map((r) => ({
      githubRepoId: r.id,
      name: r.name,
      fullName: r.full_name,
      owner: r.owner.login,
      description: r.description ?? '',
      isPrivate: r.private,
      defaultBranch: r.default_branch,
      language: r.language ?? '',
      stars: r.stargazers_count,
      forks: r.forks_count,
      openIssuesCount: r.open_issues_count,
      repoUpdatedAt: r.updated_at,
    }));
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      throw new UnauthorizedError('GitHub token expired or revoked. Please reconnect GitHub.');
    }
    throw err;
  }
}

export async function connectRepositoryToProject(
  userId: string,
  projectId: string,
  owner: string,
  name: string,
) {
  const token = await getUserAccessToken(userId);
  const gh = createGitHubClient(token);

  const repoRes = await gh.get<{
    id: number;
    name: string;
    full_name: string;
    owner: { login: string };
    description: string | null;
    private: boolean;
    default_branch: string;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    updated_at: string;
  }>(`/repos/${owner}/${name}`);

  const repo = await GitHubRepositoryModel.findOneAndUpdate(
    { projectId, fullName: repoRes.data.full_name },
    {
      projectId,
      connectedBy: userId,
      githubRepoId: repoRes.data.id,
      owner: repoRes.data.owner.login,
      name: repoRes.data.name,
      fullName: repoRes.data.full_name,
      description: repoRes.data.description ?? '',
      defaultBranch: repoRes.data.default_branch,
      isPrivate: repoRes.data.private,
      language: repoRes.data.language ?? '',
      stars: repoRes.data.stargazers_count,
      forks: repoRes.data.forks_count,
      openIssuesCount: repoRes.data.open_issues_count,
      repoUpdatedAt: new Date(repoRes.data.updated_at),
    },
    { upsert: true, new: true },
  );

  await syncRepositoryById(repo._id.toString(), userId);

  await logActivity({
    projectId,
    actorId: userId,
    action: 'github.repository_connected',
    entityType: 'github_repository',
    entityId: repo._id.toString(),
    metadata: { fullName: repo.fullName },
  });

  return GitHubRepositoryModel.findById(repo._id).lean();
}

export async function disconnectRepository(repositoryId: string, userId: string) {
  const repo = await GitHubRepositoryModel.findById(repositoryId);
  if (!repo) throw new NotFoundError('Repository not found');
  const member = await ProjectMemberModel.findOne({
    projectId: repo.projectId,
    userId,
  }).lean();
  if (!member || !['owner', 'leader'].includes(member.role)) {
    throw new ForbiddenError('Only project owners or leaders can disconnect repositories');
  }
  await GitHubRepositoryModel.findByIdAndDelete(repositoryId);
  return { disconnected: true };
}

export async function recomputeProjectContributions(projectId: string) {
  const [commits, prs, reviews, issues, accounts] = await Promise.all([
    GitHubCommitModel.find({ projectId }).lean(),
    GitHubPullRequestModel.find({ projectId }).lean(),
    GitHubReviewModel.find({ projectId }).lean(),
    GitHubIssueModel.find({ projectId }).lean(),
    GitHubAccountModel.find().lean(),
  ]);

  const usernameToUserId = new Map(
    accounts.map((a) => [a.username.toLowerCase(), a.userId]),
  );

  const map = new Map<
    string,
    {
      commitsCount: number;
      prsCreated: number;
      prsMerged: number;
      reviewsCount: number;
      issuesResolved: number;
      additions: number;
      deletions: number;
      filesChanged: number;
      lastActivityAt?: Date;
    }
  >();

  const ensure = (username: string) => {
    const key = username || 'unknown';
    if (!map.has(key)) {
      map.set(key, {
        commitsCount: 0,
        prsCreated: 0,
        prsMerged: 0,
        reviewsCount: 0,
        issuesResolved: 0,
        additions: 0,
        deletions: 0,
        filesChanged: 0,
      });
    }
    return map.get(key)!;
  };

  for (const c of commits) {
    const stat = ensure(c.authorUsername || c.authorName);
    stat.commitsCount += 1;
    stat.additions += c.additions;
    stat.deletions += c.deletions;
    stat.filesChanged += c.filesChanged;
    if (!stat.lastActivityAt || c.committedAt > stat.lastActivityAt) {
      stat.lastActivityAt = c.committedAt;
    }
  }

  for (const pr of prs) {
    const stat = ensure(pr.authorUsername);
    stat.prsCreated += 1;
    if (pr.state === 'merged') stat.prsMerged += 1;
    stat.additions += pr.additions;
    stat.deletions += pr.deletions;
    stat.filesChanged += pr.changedFiles;
    if (!stat.lastActivityAt || pr.createdAtGh > stat.lastActivityAt) {
      stat.lastActivityAt = pr.createdAtGh;
    }
  }

  for (const r of reviews) {
    const stat = ensure(r.reviewerUsername);
    stat.reviewsCount += 1;
    if (!stat.lastActivityAt || r.submittedAt > stat.lastActivityAt) {
      stat.lastActivityAt = r.submittedAt;
    }
  }

  for (const iss of issues) {
    if (iss.state === 'closed') {
      const target = iss.assignees[0] || iss.creatorUsername;
      const stat = ensure(target);
      stat.issuesResolved += 1;
    }
  }

  for (const [githubUsername, stat] of map.entries()) {
    await ContributionRecordModel.findOneAndUpdate(
      { projectId, githubUsername },
      {
        ...stat,
        userId: usernameToUserId.get(githubUsername.toLowerCase()),
      },
      { upsert: true, new: true },
    );
  }
}

export async function syncRepositoryById(repositoryId: string, userId: string) {
  const repo = await GitHubRepositoryModel.findById(repositoryId);
  if (!repo) throw new NotFoundError('Repository not found');

  const token = await getUserAccessToken(userId);
  const gh = createGitHubClient(token);
  const projectId = repo.projectId.toString();

  // Sync recent commits
  const commitsRes = await gh.get<
    Array<{
      sha: string;
      html_url: string;
      commit: {
        message: string;
        author: { name: string; email: string; date: string };
        committer: { name: string };
      };
      author: { login: string } | null;
    }>
  >(`/repos/${repo.fullName}/commits`, { params: { per_page: 50 } });

  for (const c of commitsRes.data) {
    const linkedTaskId = await resolveTaskId(projectId, c.commit.message);
    await GitHubCommitModel.findOneAndUpdate(
      { repositoryId: repo._id, sha: c.sha },
      {
        repositoryId: repo._id,
        projectId: repo.projectId,
        sha: c.sha,
        message: c.commit.message,
        authorName: c.commit.author?.name ?? '',
        authorEmail: c.commit.author?.email ?? '',
        authorUsername: c.author?.login ?? c.commit.author?.name ?? '',
        committerName: c.commit.committer?.name ?? '',
        branch: repo.defaultBranch,
        committedAt: new Date(c.commit.author?.date ?? Date.now()),
        url: c.html_url,
        linkedTaskId,
      },
      { upsert: true },
    );
  }

  // Sync pull requests & reviews
  const prsRes = await gh.get<
    Array<{
      number: number;
      title: string;
      body: string | null;
      user: { login: string } | null;
      state: 'open' | 'closed';
      created_at: string;
      merged_at: string | null;
      html_url: string;
      head: { ref: string };
      base: { ref: string };
      requested_reviewers?: Array<{ login: string }>;
    }>
  >(`/repos/${repo.fullName}/pulls`, { params: { state: 'all', per_page: 30 } });

  for (const pr of prsRes.data) {
    const state = pr.merged_at ? 'merged' : pr.state;
    const linkedTaskId = await resolveTaskId(
      projectId,
      `${pr.head.ref} ${pr.title} ${pr.body ?? ''}`,
    );

    await GitHubPullRequestModel.findOneAndUpdate(
      { repositoryId: repo._id, prNumber: pr.number },
      {
        repositoryId: repo._id,
        projectId: repo.projectId,
        prNumber: pr.number,
        title: pr.title,
        description: pr.body ?? '',
        authorUsername: pr.user?.login ?? 'unknown',
        reviewers: (pr.requested_reviewers ?? []).map((r) => r.login),
        state,
        headBranch: pr.head.ref,
        baseBranch: pr.base.ref,
        createdAtGh: new Date(pr.created_at),
        mergedAtGh: pr.merged_at ? new Date(pr.merged_at) : undefined,
        url: pr.html_url,
        linkedTaskId,
      },
      { upsert: true },
    );

    const reviewsRes = await gh
      .get<
        Array<{
          id: number;
          user: { login: string } | null;
          state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
          body: string | null;
          submitted_at: string;
        }>
      >(`/repos/${repo.fullName}/pulls/${pr.number}/reviews`)
      .catch(() => ({ data: [] }));

    for (const rev of reviewsRes.data) {
      await GitHubReviewModel.findOneAndUpdate(
        { repositoryId: repo._id, githubReviewId: rev.id },
        {
          repositoryId: repo._id,
          projectId: repo.projectId,
          prNumber: pr.number,
          githubReviewId: rev.id,
          reviewerUsername: rev.user?.login ?? 'unknown',
          state: rev.state,
          body: rev.body ?? '',
          submittedAt: new Date(rev.submitted_at ?? Date.now()),
        },
        { upsert: true },
      );
    }
  }

  // Sync issues (excluding PRs)
  const issuesRes = await gh.get<
    Array<{
      number: number;
      title: string;
      user: { login: string } | null;
      assignees: Array<{ login: string }>;
      labels: Array<{ name: string }>;
      state: 'open' | 'closed';
      html_url: string;
      pull_request?: unknown;
    }>
  >(`/repos/${repo.fullName}/issues`, { params: { state: 'all', per_page: 30 } });

  for (const iss of issuesRes.data) {
    if (iss.pull_request) continue;
    const linkedTaskId = await resolveTaskId(projectId, iss.title);
    await GitHubIssueModel.findOneAndUpdate(
      { repositoryId: repo._id, issueNumber: iss.number },
      {
        repositoryId: repo._id,
        projectId: repo.projectId,
        issueNumber: iss.number,
        title: iss.title,
        creatorUsername: iss.user?.login ?? 'unknown',
        assignees: iss.assignees.map((a) => a.login),
        labels: iss.labels.map((l) => l.name),
        state: iss.state,
        url: iss.html_url,
        linkedTaskId,
      },
      { upsert: true },
    );
  }

  repo.lastSyncedAt = new Date();
  repo.openPrsCount = prsRes.data.filter((p) => p.state === 'open').length;
  await repo.save();

  await recomputeProjectContributions(projectId);
  emitToProject(projectId, 'github:synced', { repositoryId: repo._id });

  return { synced: true, lastSyncedAt: repo.lastSyncedAt };
}

export function verifyWebhookSignature(rawBody: Buffer, signatureHeader?: string): boolean {
  if (!env.GITHUB_WEBHOOK_SECRET) {
    return env.NODE_ENV !== 'production';
  }
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected = `sha256=${crypto
    .createHmac('sha256', env.GITHUB_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex')}`;

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function processWebhookEvent(params: {
  deliveryId: string;
  eventType: string;
  payload: Record<string, unknown>;
  rawBody: Buffer;
}) {
  const existing = await GitHubWebhookEventModel.findOne({
    deliveryId: params.deliveryId,
  }).lean();
  if (existing) {
    return { duplicate: true, status: existing.status };
  }

  const repoPayload = params.payload.repository as { full_name?: string } | undefined;
  const fullName = repoPayload?.full_name ?? '';
  const payloadHash = crypto.createHash('sha256').update(params.rawBody).digest('hex');

  const eventDoc = await GitHubWebhookEventModel.create({
    deliveryId: params.deliveryId,
    eventType: params.eventType,
    repositoryFullName: fullName,
    payloadHash,
    status: 'received',
  });

  try {
    const linkedRepos = await GitHubRepositoryModel.find({ fullName });
    for (const repo of linkedRepos) {
      const projectId = repo.projectId.toString();

      if (params.eventType === 'push') {
        const ref = String(params.payload.ref ?? '').replace('refs/heads/', '');
        const commits = (params.payload.commits as Array<Record<string, unknown>>) ?? [];
        for (const c of commits) {
          const msg = String(c.message ?? '');
          const linkedTaskId = await resolveTaskId(projectId, `${ref} ${msg}`);
          const author = (c.author as { name?: string; email?: string; username?: string }) ?? {};
          await GitHubCommitModel.findOneAndUpdate(
            { repositoryId: repo._id, sha: String(c.id) },
            {
              repositoryId: repo._id,
              projectId: repo.projectId,
              sha: String(c.id),
              message: msg,
              authorName: author.name ?? '',
              authorEmail: author.email ?? '',
              authorUsername: author.username ?? author.name ?? '',
              branch: ref || repo.defaultBranch,
              committedAt: new Date(String(c.timestamp ?? Date.now())),
              url: String(c.url ?? ''),
              linkedTaskId,
            },
            { upsert: true },
          );
        }
      } else if (params.eventType === 'pull_request') {
        const pr = params.payload.pull_request as Record<string, unknown> | undefined;
        if (pr) {
          const state = pr.merged ? 'merged' : (pr.state as 'open' | 'closed');
          const head = (pr.head as { ref?: string })?.ref ?? '';
          const base = (pr.base as { ref?: string })?.ref ?? 'main';
          const title = String(pr.title ?? '');
          const body = String(pr.body ?? '');
          const linkedTaskId = await resolveTaskId(projectId, `${head} ${title} ${body}`);

          await GitHubPullRequestModel.findOneAndUpdate(
            { repositoryId: repo._id, prNumber: Number(pr.number) },
            {
              repositoryId: repo._id,
              projectId: repo.projectId,
              prNumber: Number(pr.number),
              title,
              description: body,
              authorUsername: ((pr.user as { login?: string })?.login) ?? 'unknown',
              state,
              headBranch: head,
              baseBranch: base,
              createdAtGh: new Date(String(pr.created_at ?? Date.now())),
              mergedAtGh: pr.merged_at ? new Date(String(pr.merged_at)) : undefined,
              changedFiles: Number(pr.changed_files ?? 0),
              additions: Number(pr.additions ?? 0),
              deletions: Number(pr.deletions ?? 0),
              url: String(pr.html_url ?? ''),
              linkedTaskId,
            },
            { upsert: true },
          );

          // Optional task transition on PR merge (never on commit alone)
          if (state === 'merged' && linkedTaskId) {
            const project = await ProjectModel.findById(projectId).lean();
            if (project?.autoTransitionOnPrMerge) {
              await TaskModel.findByIdAndUpdate(linkedTaskId, { status: 'in_review' });
            }
          }
        }
      } else if (params.eventType === 'pull_request_review') {
        const review = params.payload.review as Record<string, unknown> | undefined;
        const pr = params.payload.pull_request as { number?: number } | undefined;
        if (review && pr?.number) {
          await GitHubReviewModel.findOneAndUpdate(
            { repositoryId: repo._id, githubReviewId: Number(review.id) },
            {
              repositoryId: repo._id,
              projectId: repo.projectId,
              prNumber: pr.number,
              githubReviewId: Number(review.id),
              reviewerUsername: ((review.user as { login?: string })?.login) ?? 'unknown',
              state: String(review.state ?? 'COMMENTED').toUpperCase(),
              body: String(review.body ?? ''),
              submittedAt: new Date(String(review.submitted_at ?? Date.now())),
            },
            { upsert: true },
          );
        }
      } else if (params.eventType === 'issues') {
        const issue = params.payload.issue as Record<string, unknown> | undefined;
        if (issue) {
          const title = String(issue.title ?? '');
          const linkedTaskId = await resolveTaskId(projectId, title);
          await GitHubIssueModel.findOneAndUpdate(
            { repositoryId: repo._id, issueNumber: Number(issue.number) },
            {
              repositoryId: repo._id,
              projectId: repo.projectId,
              issueNumber: Number(issue.number),
              title,
              creatorUsername: ((issue.user as { login?: string })?.login) ?? 'unknown',
              state: (issue.state as 'open' | 'closed') ?? 'open',
              url: String(issue.html_url ?? ''),
              linkedTaskId,
            },
            { upsert: true },
          );
        }
      }

      await recomputeProjectContributions(projectId);
      emitToProject(projectId, 'github:webhook_processed', {
        eventType: params.eventType,
        repository: fullName,
      });
    }

    eventDoc.status = 'processed';
    eventDoc.processedAt = new Date();
    await eventDoc.save();

    return { processed: true };
  } catch (err) {
    eventDoc.status = 'failed';
    eventDoc.errorMessage = err instanceof Error ? err.message : 'Webhook error';
    await eventDoc.save();
    throw err;
  }
}

export async function getProjectGitHubOverview(projectId: string) {
  const [repositories, commits, pullRequests, reviews, issues, contributions] =
    await Promise.all([
      GitHubRepositoryModel.find({ projectId }).lean(),
      GitHubCommitModel.find({ projectId }).sort({ committedAt: -1 }).limit(30).lean(),
      GitHubPullRequestModel.find({ projectId }).sort({ createdAtGh: -1 }).limit(20).lean(),
      GitHubReviewModel.find({ projectId }).sort({ submittedAt: -1 }).limit(20).lean(),
      GitHubIssueModel.find({ projectId }).sort({ updatedAt: -1 }).limit(20).lean(),
      ContributionRecordModel.find({ projectId })
        .populate('userId', 'name email avatarUrl')
        .sort({ commitsCount: -1 })
        .lean(),
    ]);

  return {
    repositories,
    commits,
    pullRequests,
    reviews,
    issues,
    contributions,
  };
}

export async function linkTaskToGitHub(
  taskId: string,
  input: {
    issueNumber?: number;
    prNumber?: number;
    branch?: string;
    commitSha?: string;
  },
) {
  const task = await TaskModel.findById(taskId);
  if (!task) throw new NotFoundError('Task not found');

  if (input.issueNumber !== undefined) task.githubIssueNumber = input.issueNumber;
  if (input.prNumber !== undefined) task.githubPrNumber = input.prNumber;
  if (input.branch !== undefined) task.githubBranch = input.branch;
  await task.save();

  if (input.commitSha) {
    await GitHubCommitModel.findOneAndUpdate(
      { projectId: task.projectId, sha: input.commitSha },
      { linkedTaskId: task._id },
    );
  }
  if (input.prNumber) {
    await GitHubPullRequestModel.findOneAndUpdate(
      { projectId: task.projectId, prNumber: input.prNumber },
      { linkedTaskId: task._id },
    );
  }
  if (input.issueNumber) {
    await GitHubIssueModel.findOneAndUpdate(
      { projectId: task.projectId, issueNumber: input.issueNumber },
      { linkedTaskId: task._id },
    );
  }

  return task;
}
