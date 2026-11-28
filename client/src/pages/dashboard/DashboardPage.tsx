import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FolderKanban,
  GitCommitHorizontal,
  GitPullRequest,
  Mail,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import type { Task, TeamInvitation } from '../../types';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/analytics/dashboard');
      return res.data.data;
    },
  });

  const { data: invitations = [] } = useQuery<TeamInvitation[]>({
    queryKey: ['team-invitations'],
    queryFn: async () => (await api.get('/teams/invitations/me')).data.data,
  });

  const respondInviteMutation = useMutation({
    mutationFn: async ({
      invitationId,
      action,
    }: {
      invitationId: string;
      action: 'accept' | 'reject';
    }) => {
      await api.post(`/teams/invitations/${invitationId}/respond`, { action });
    },
    onSuccess: (_d, vars) => {
      toast.success(
        vars.action === 'accept' ? 'Accepted team invitation!' : 'Invitation declined',
      );
      void queryClient.invalidateQueries({ queryKey: ['team-invitations'] });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 rounded-lg bg-[#2A2A2A]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-[#2A2A2A]" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 h-64 rounded-xl bg-[#2A2A2A]" />
          <div className="space-y-4">
            <div className="h-32 rounded-xl bg-[#2A2A2A]" />
            <div className="h-32 rounded-xl bg-[#2A2A2A]" />
          </div>
        </div>
      </div>
    );
  }

  const summary = data?.summary ?? {
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    assignedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  };
  const contrib = data?.personalContributionStats ?? {
    commits: 0,
    prsMerged: 0,
    reviews: 0,
    issuesResolved: 0,
  };
  const assignedTasks: Task[] = data?.assignedTasksList ?? [];
  const filteredTasks =
    statusFilter === 'all'
      ? assignedTasks
      : assignedTasks.filter((t) => t.status === statusFilter);

  // Compute semester label
  const now = new Date();
  const month = now.getMonth(); // 0=Jan
  const semesterLabel = month >= 7 ? 'FALL' : month >= 1 ? 'SPRING' : 'WINTER';
  const semesterYear = now.getFullYear();

  const firstName = user?.name?.split(' ')[0] ?? 'User';

  return (
    <div className="space-y-6">
      {/* ─── Page Header ─── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Welcome back, {firstName}
            </h1>
            {/* LIVE badge */}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
            {/* Semester badge */}
            <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
              {semesterLabel} {semesterYear}
            </span>
          </div>
          <p className="text-sm text-[#8E8E8E]">
            Here is your live execution summary across hackathons and capstones.
          </p>
        </div>

        <button
          onClick={() => navigate('/projects')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c5303c] transition-colors shadow-lg shadow-[#E63946]/20 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* ─── Pending Team Invitations (kept for students/team leaders) ─── */}
      {invitations.length > 0 && (
        <div className="rounded-xl border border-[#E63946]/40 bg-[#1E1E1E] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#E63946]" />
            <h2 className="text-sm font-bold text-white">
              Pending Invitations ({invitations.length})
            </h2>
          </div>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div
                key={inv._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#2A2A2A] px-3.5 py-2.5 border border-[#363636]"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {inv.teamId?.name}{' '}
                    <span className="ml-1 rounded-full bg-[#C0C0C0]/10 px-2 py-0.5 text-[10px] font-medium text-[#C0C0C0]">
                      {inv.role}
                    </span>
                  </p>
                  <p className="text-xs text-[#8E8E8E]">
                    Invited by {inv.inviterId?.name} ({inv.inviterId?.role?.replace('_', ' ')})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      respondInviteMutation.mutate({
                        invitationId: inv._id,
                        action: 'accept',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    onClick={() =>
                      respondInviteMutation.mutate({
                        invitationId: inv._id,
                        action: 'reject',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c5303c] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── KPI Cards ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Active Projects */}
        <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#8E8E8E] uppercase tracking-wider">
              Active Projects
            </span>
            <FolderKanban className="h-4 w-4 text-[#555]" />
          </div>
          <p className="text-3xl font-bold text-white leading-none">{summary.activeProjects}</p>
          <p className="mt-2 text-xs text-[#666]">
            {summary.totalProjects} total · {summary.completedProjects} completed
          </p>
        </div>

        {/* Pending Tasks */}
        <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#8E8E8E] uppercase tracking-wider">
              Pending Tasks
            </span>
            <Clock className="h-4 w-4 text-[#555]" />
          </div>
          <p className="text-3xl font-bold text-white leading-none">{summary.pendingTasks}</p>
          <p className="mt-2 text-xs text-[#666]">of {summary.assignedTasks} assigned to you</p>
        </div>

        {/* Overdue Tasks */}
        <div
          className={`rounded-xl border bg-[#1A1A1A] p-5 ${
            summary.overdueTasks > 0 ? 'border-[#E63946]/30' : 'border-[#2E2E2E]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#8E8E8E] uppercase tracking-wider">
              Overdue Tasks
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${summary.overdueTasks > 0 ? 'text-[#E63946]' : 'text-[#555]'}`}
            />
          </div>
          <p
            className={`text-3xl font-bold leading-none ${
              summary.overdueTasks > 0 ? 'text-[#FF6B76]' : 'text-white'
            }`}
          >
            {summary.overdueTasks}
          </p>
          <p className="mt-2 text-xs text-[#666]">Requires immediate attention</p>
        </div>

        {/* Verified GitHub Proof */}
        <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#8E8E8E] uppercase tracking-wider">
              Verified GitHub Proof
            </span>
            <GitCommitHorizontal className="h-4 w-4 text-[#E63946]" />
          </div>
          <p className="text-3xl font-bold text-white leading-none">{contrib.commits}</p>
          <p className="mt-2 text-xs text-[#666]">
            {contrib.commits} commits · {contrib.prsMerged} PRs · {contrib.reviews} reviews
          </p>
        </div>
      </div>

      {/* ─── Main Content Grid ─── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* My Assigned Tasks */}
        <div className="lg:col-span-2 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-white">My Assigned Tasks</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg bg-[#242424] border border-[#363636] px-2.5 py-1.5 text-xs text-[#C0C0C0] focus:outline-none focus:border-[#E63946]/50 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="blocked">Blocked</option>
              <option value="done">Done</option>
            </select>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#363636] text-[#555]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#8E8E8E]">No tasks match this filter</p>
                <p className="mt-1 text-xs text-[#5B9EE6] italic">
                  Create a project or assign yourself tasks to track execution here.
                </p>
              </div>
              <button
                onClick={() => navigate('/projects')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#363636] px-4 py-2 text-xs font-semibold text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Project
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#2A2A2A]">
              {filteredTasks.slice(0, 8).map((task) => {
                const proj =
                  typeof task.projectId === 'object' ? task.projectId : undefined;
                return (
                  <div
                    key={task._id}
                    className="flex items-center justify-between py-3 gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#E63946]">{task.taskKey}</span>
                        <span className="truncate text-sm font-medium text-[#E5E5E5]">
                          {task.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#666]">
                        {proj?.name ?? 'Project'} · Priority: {task.priority}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        task.status === 'done'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : task.status === 'blocked'
                            ? 'bg-[#E63946]/15 text-[#FF6B76]'
                            : task.status === 'in_progress'
                              ? 'bg-blue-500/15 text-blue-400'
                              : 'bg-[#C0C0C0]/10 text-[#C0C0C0]'
                      }`}
                    >
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Upcoming Deadlines */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="h-4 w-4 text-[#E63946]" />
              <h2 className="text-sm font-semibold text-white">Upcoming Deadlines</h2>
            </div>
            {(data?.upcomingDeadlines ?? []).length === 0 ? (
              <p className="text-xs text-[#666]">No upcoming deadlines.</p>
            ) : (
              <div className="space-y-2.5">
                {(data?.upcomingDeadlines ?? []).map(
                  (p: { _id: string; name: string; deadline: string; type: string }) => (
                    <Link
                      key={p._id}
                      to={`/projects/${p._id}`}
                      className="flex items-center justify-between rounded-lg bg-[#242424] px-3 py-2.5 hover:border hover:border-[#E63946]/30 transition-all group"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#E5E5E5] group-hover:text-white transition-colors">
                          {p.name}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-sm px-1.5 py-px text-[9px] font-bold uppercase tracking-wider ${
                            p.type === 'capstone'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-blue-500/15 text-blue-400'
                          }`}
                        >
                          {p.type}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#8E8E8E] shrink-0 ml-2">
                        {new Date(p.deadline).toLocaleDateString('en-US', {
                          month: '2-digit',
                          day: '2-digit',
                          year: 'numeric',
                        })}
                      </span>
                    </Link>
                  ),
                )}
              </div>
            )}
          </div>

          {/* Recent GitHub Activity */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
            <div className="flex items-center gap-2 mb-4">
              <GitPullRequest className="h-4 w-4 text-[#E63946]" />
              <h2 className="text-sm font-semibold text-white">Recent GitHub Activity</h2>
            </div>
            {(data?.recentGitHubActivity ?? []).length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-[#666]">
                  Connect a GitHub repository in a project to track real commits.
                </p>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#555]">0 repositories linked</span>
                  <Link
                    to="/github"
                    className="text-xs font-semibold text-[#E63946] hover:underline"
                  >
                    Connect Repo →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {(data?.recentGitHubActivity ?? []).slice(0, 5).map(
                  (c: {
                    _id: string;
                    sha: string;
                    message: string;
                    authorUsername: string;
                  }) => (
                    <div key={c._id} className="rounded-lg bg-[#242424] px-3 py-2">
                      <p className="truncate text-xs font-medium text-[#E5E5E5]">{c.message}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#666]">
                        {c.sha.slice(0, 7)} · @{c.authorUsername}
                      </p>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
