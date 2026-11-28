import { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { env } from '../../config/env.js';
import { generateRandomToken } from '../../utils/jwt.js';
import { parsePagination, sendPaginated, sendSuccess } from '../../utils/response.js';
import { BadRequestError, UnauthorizedError } from '../../utils/errors.js';
import { GitHubCommitModel } from './commit.model.js';
import { GitHubPullRequestModel } from './pullRequest.model.js';
import { GitHubReviewModel } from './review.model.js';
import { GitHubIssueModel } from './issue.model.js';
import { ContributionRecordModel } from './contributionRecord.model.js';
import * as githubService from './service.js';

const OAUTH_STATE_COOKIE = 'cf_gh_oauth_state';

export async function connect(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const state = generateRandomToken(16);
    res.cookie(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000,
    });
    const url = githubService.buildOAuthAuthorizeUrl(state);
    sendSuccess(res, { authorizeUrl: url });
  } catch (err) {
    next(err);
  }
}

export async function callback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const code = String(req.query.code ?? '');
    const state = String(req.query.state ?? '');
    const expectedState = req.cookies?.[OAUTH_STATE_COOKIE] as string | undefined;

    if (!code || !state || !expectedState || state !== expectedState) {
      throw new BadRequestError('Invalid GitHub OAuth state or code');
    }

    res.clearCookie(OAUTH_STATE_COOKIE);
    const account = await githubService.handleOAuthCallback(req.user!.id, code);
    res.redirect(`${env.CLIENT_URL}/github?connected=${account.username}`);
  } catch (err) {
    next(err);
  }
}

export async function account(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const acc = await githubService.getMyGitHubAccount(req.user!.id);
    sendSuccess(res, acc);
  } catch (err) {
    next(err);
  }
}

export async function disconnect(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await githubService.disconnectGitHub(req.user!.id);
    sendSuccess(res, result, 'GitHub disconnected');
  } catch (err) {
    next(err);
  }
}

export async function repositories(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = Number(req.query.page) || 1;
    const repos = await githubService.listAccessibleRepositories(req.user!.id, page);
    sendSuccess(res, repos);
  } catch (err) {
    next(err);
  }
}

export async function connectRepository(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const repo = await githubService.connectRepositoryToProject(
      req.user!.id,
      req.body.projectId,
      req.body.owner,
      req.body.name,
    );
    sendSuccess(res, repo, 'Repository connected and synced', 201);
  } catch (err) {
    next(err);
  }
}

export async function disconnectRepository(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await githubService.disconnectRepository(
      String(req.params.repositoryId),
      req.user!.id,
    );
    sendSuccess(res, result, 'Repository disconnected');
  } catch (err) {
    next(err);
  }
}

export async function syncRepository(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await githubService.syncRepositoryById(
      String(req.params.repositoryId),
      req.user!.id,
    );
    sendSuccess(res, result, 'Repository synced');
  } catch (err) {
    next(err);
  }
}

export async function webhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body));
    const signature = req.headers['x-hub-signature-256'] as string | undefined;
    if (!githubService.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedError('Invalid GitHub webhook signature');
    }

    const deliveryId = String(req.headers['x-github-delivery'] ?? '');
    const eventType = String(req.headers['x-github-event'] ?? 'unknown');
    if (!deliveryId) {
      throw new BadRequestError('Missing X-GitHub-Delivery header');
    }

    const result = await githubService.processWebhookEvent({
      deliveryId,
      eventType,
      payload: req.body,
      rawBody,
    });
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function projectActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await githubService.getProjectGitHubOverview(
      String(req.params.projectId),
    );
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function projectContributions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const contributions = await ContributionRecordModel.find({
      projectId: String(req.params.projectId),
    })
      .populate('userId', 'name email avatarUrl')
      .sort({ commitsCount: -1 })
      .lean();
    sendSuccess(res, contributions);
  } catch (err) {
    next(err);
  }
}

export async function projectCommits(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const projectId = String(req.params.projectId);
    const [items, total] = await Promise.all([
      GitHubCommitModel.find({ projectId })
        .sort({ committedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GitHubCommitModel.countDocuments({ projectId }),
    ]);
    sendPaginated(res, items, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

export async function projectPullRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const prs = await GitHubPullRequestModel.find({
      projectId: String(req.params.projectId),
    })
      .sort({ createdAtGh: -1 })
      .lean();
    sendSuccess(res, prs);
  } catch (err) {
    next(err);
  }
}

export async function projectReviews(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviews = await GitHubReviewModel.find({
      projectId: String(req.params.projectId),
    })
      .sort({ submittedAt: -1 })
      .lean();
    sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
}

export async function projectIssues(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const issues = await GitHubIssueModel.find({
      projectId: String(req.params.projectId),
    })
      .sort({ updatedAt: -1 })
      .lean();
    sendSuccess(res, issues);
  } catch (err) {
    next(err);
  }
}

export async function linkTask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await githubService.linkTaskToGitHub(
      String(req.params.taskId),
      req.body,
    );
    sendSuccess(res, task, 'Task linked to GitHub');
  } catch (err) {
    next(err);
  }
}
