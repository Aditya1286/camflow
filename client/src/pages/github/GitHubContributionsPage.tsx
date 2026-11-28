import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { GitBranch, GitCommitHorizontal, GitPullRequest, Link2, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, EmptyState } from '../../components/ui/Primitives';
import type { Project } from '../../types';

export function GitHubContributionsPage() {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const queryClient = useQueryClient();

  const { data: ghAccount } = useQuery({
    queryKey: ['github-account'],
    queryFn: async () => (await api.get('/github/account')).data.data,
  });

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data.data,
  });

  const activeProjectId = selectedProjectId || projects[0]?._id || '';

  const { data: projectGh } = useQuery({
    queryKey: ['github', activeProjectId],
    queryFn: async () => (await api.get(`/projects/${activeProjectId}/github/activity`)).data.data,
    enabled: Boolean(activeProjectId),
  });

  const { data: accessibleRepos = [], refetch: fetchRepos } = useQuery({
    queryKey: ['github-repos'],
    queryFn: async () => (await api.get('/github/repositories')).data.data,
    enabled: Boolean(ghAccount),
  });

  const connectOAuthMutation = useMutation({
    mutationFn: async () => {
      const res = await api.get('/github/connect');
      window.location.href = res.data.data.authorizeUrl;
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'GitHub OAuth not configured in .env';
      toast.error(msg);
    },
  });

  const connectRepoMutation = useMutation({
    mutationFn: async ({ owner, name }: { owner: string; name: string }) => {
      await api.post('/github/repositories/connect', {
        projectId: activeProjectId,
        owner,
        name,
      });
    },
    onSuccess: () => {
      toast.success('Repository connected & synced!');
      void queryClient.invalidateQueries({ queryKey: ['github', activeProjectId] });
    },
  });

  const syncRepoMutation = useMutation({
    mutationFn: async (repositoryId: string) => {
      await api.post(`/github/sync/${repositoryId}`);
    },
    onSuccess: () => {
      toast.success('Repository synced with GitHub');
      void queryClient.invalidateQueries({ queryKey: ['github', activeProjectId] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">GitHub Contributions</h1>
          <p className="text-sm text-[#8E8E8E]">
            Verifiable commits, pull requests, code reviews, and task-linked proof.
          </p>
        </div>

        {ghAccount ? (
          <div className="flex items-center gap-3">
            <Badge tone="green">Connected as @{ghAccount.username}</Badge>
            <Button variant="secondary" size="sm" onClick={() => void fetchRepos()}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Repos
            </Button>
          </div>
        ) : (
          <Button onClick={() => connectOAuthMutation.mutate()}>
            <GitBranch className="h-4 w-4" /> Connect GitHub Account
          </Button>
        )}
      </div>

      {/* Project selector */}
      {projects.length > 0 && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-[#8E8E8E]">Project Context:</span>
          <select
            value={activeProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3 py-1.5 text-sm text-[#E5E5E5]"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Connect Repository */}
      {ghAccount && accessibleRepos.length > 0 && activeProjectId && (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-white">
            Link an Accessible Repository to This Project
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {accessibleRepos.slice(0, 6).map(
              (r: { githubRepoId: number; fullName: string; owner: string; name: string; language: string }) => (
                <div
                  key={r.githubRepoId}
                  className="flex items-center justify-between rounded-lg bg-[#1E1E1E] px-3 py-2 border border-[#363636]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#E5E5E5]">
                      {r.fullName}
                    </p>
                    <p className="text-[10px] text-[#8E8E8E]">{r.language || 'Code'}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      connectRepoMutation.mutate({ owner: r.owner, name: r.name })
                    }
                  >
                    <Link2 className="h-3 w-3" /> Link
                  </Button>
                </div>
              ),
            )}
          </div>
        </Card>
      )}

      {/* Contribution Proof */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-white">
          Verified Member Contribution Proof
        </h2>
        {(projectGh?.contributions ?? []).length === 0 ? (
          <EmptyState
            icon={<GitCommitHorizontal className="h-6 w-6" />}
            title="No GitHub contributions synced yet"
            description="Connect your GitHub account and link a repository to this project to track real commits, PRs, and code reviews."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projectGh.contributions.map(
              (c: {
                _id: string;
                githubUsername: string;
                commitsCount: number;
                prsCreated: number;
                prsMerged: number;
                reviewsCount: number;
                issuesResolved: number;
              }) => (
                <div
                  key={c._id}
                  className="rounded-xl bg-[#1E1E1E] border border-[#363636] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-white">
                      @{c.githubUsername}
                    </span>
                    <Badge tone="red">{c.commitsCount} commits</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-[#A0A0A0] pt-1">
                    <span>PRs Merged: {c.prsMerged}</span>
                    <span>PRs Created: {c.prsCreated}</span>
                    <span>Code Reviews: {c.reviewsCount}</span>
                    <span>Issues Closed: {c.issuesResolved}</span>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </Card>

      {/* Connected Repos & Recent PRs */}
      {(projectGh?.repositories ?? []).length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Connected Repositories</h3>
            {projectGh.repositories.map(
              (repo: { _id: string; fullName: string; defaultBranch: string; stars: number }) => (
                <div
                  key={repo._id}
                  className="flex items-center justify-between rounded-lg bg-[#1E1E1E] px-3 py-2.5"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-white">
                      {repo.fullName}
                    </p>
                    <p className="text-[11px] text-[#8E8E8E]">
                      Branch: {repo.defaultBranch} · ★ {repo.stars}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => syncRepoMutation.mutate(repo._id)}
                  >
                    <RefreshCw className="h-3 w-3" /> Sync
                  </Button>
                </div>
              ),
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <GitPullRequest className="h-4 w-4 text-[#E63946]" />
              <h3 className="text-sm font-semibold text-white">Recent Pull Requests</h3>
            </div>
            {(projectGh.pullRequests ?? []).slice(0, 6).map(
              (pr: { _id: string; prNumber: number; title: string; state: string; authorUsername: string }) => (
                <div
                  key={pr._id}
                  className="flex items-center justify-between rounded-lg bg-[#1E1E1E] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#E5E5E5]">
                      #{pr.prNumber} {pr.title}
                    </p>
                    <p className="text-[11px] text-[#8E8E8E]">@{pr.authorUsername}</p>
                  </div>
                  <Badge tone={pr.state === 'merged' ? 'green' : 'silver'}>
                    {pr.state}
                  </Badge>
                </div>
              ),
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
