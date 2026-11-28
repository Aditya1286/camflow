import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Download,
  Flame,
  GitBranch,
  GraduationCap,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { KanbanBoard } from '../../components/tasks/KanbanBoard';
import type { Milestone, RiskFactor, Task } from '../../types';

export function ProjectWorkspacePage() {
  const { projectId = '' } = useParams();
  const [tab, setTab] = useState<'overview' | 'tasks' | 'risks' | 'github'>('overview');

  useSocket(projectId);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}/overview`)).data.data,
    enabled: Boolean(projectId),
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}/tasks`)).data.data,
    enabled: Boolean(projectId),
  });

  const { data: riskData } = useQuery({
    queryKey: ['risks', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}/risks`)).data.data,
    enabled: Boolean(projectId),
  });

  const { data: githubData } = useQuery({
    queryKey: ['github', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}/github/activity`)).data.data,
    enabled: Boolean(projectId) && tab === 'github',
  });

  if (isLoading || !overview) {
    return <div className="h-64 rounded-xl bg-[#2A2A2A] animate-pulse" />;
  }

  const { project, stats, githubStats, upcomingMilestones = [] } = overview;

  const downloadPdf = async (reportType: 'progress' | 'contributions' | 'submission') => {
    const res = await api.get(`/projects/${projectId}/reports/${reportType}`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusflow-${project.key}-${reportType}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold text-[#E63946]">{project.key}</span>
            <Badge tone={project.type === 'hackathon' ? 'red' : 'blue'}>{project.type}</Badge>
            <Badge
              tone={
                stats.healthStatus === 'healthy'
                  ? 'green'
                  : stats.healthStatus === 'at_risk'
                    ? 'amber'
                    : 'red'
              }
            >
              Health: {stats.healthStatus.replace('_', ' ')}
            </Badge>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">{project.name}</h1>
          <p className="mt-1 text-sm text-[#8E8E8E]">{project.description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {project.type === 'hackathon' ? (
            <Link to={`/hackathon?projectId=${projectId}`}>
              <Button variant="secondary" size="sm">
                <Flame className="h-3.5 w-3.5 text-[#E63946]" /> Hackathon Mode
              </Button>
            </Link>
          ) : (
            <Link to={`/capstone?projectId=${projectId}`}>
              <Button variant="secondary" size="sm">
                <GraduationCap className="h-3.5 w-3.5 text-sky-400" /> Capstone Mode
              </Button>
            </Link>
          )}
          <Button variant="secondary" size="sm" onClick={() => downloadPdf('progress')}>
            <Download className="h-3.5 w-3.5" /> Export PDF
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#363636] pb-3">
        {(['overview', 'tasks', 'risks', 'github'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${
              tab === t
                ? 'bg-[#E63946] text-white'
                : 'bg-[#2A2A2A] text-[#C0C0C0] hover:bg-[#363636]'
            }`}
          >
            {t === 'risks' ? 'Team Risk Radar' : t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <span className="text-xs text-[#8E8E8E]">Completion</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {stats.completionPercentage}%
              </p>
              <p className="text-xs text-[#8E8E8E]">
                {stats.completedTasks}/{stats.totalTasks} tasks done
              </p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">Milestones</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {stats.completedMilestones}/{stats.totalMilestones}
              </p>
              <p className="text-xs text-[#8E8E8E]">Completed milestones</p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">GitHub Proof</span>
              <p className="mt-1 text-2xl font-bold text-white">{githubStats.commits}</p>
              <p className="text-xs text-[#8E8E8E]">
                commits · {githubStats.prsMerged} merged PRs
              </p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">Risk Radar Score</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {riskData?.healthScore ?? 100}/100
              </p>
              <p className="text-xs text-[#8E8E8E]">
                Overall risk: {riskData?.overallRisk ?? 'low'}
              </p>
            </Card>
          </div>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-white">Upcoming Milestones</h2>
            {upcomingMilestones.length === 0 ? (
              <p className="text-xs text-[#8E8E8E]">All milestones completed!</p>
            ) : (
              <div className="space-y-2">
                {upcomingMilestones.map((m: Milestone) => (
                  <div
                    key={m._id}
                    className="flex items-center justify-between rounded-lg bg-[#1E1E1E] px-3.5 py-2.5"
                  >
                    <span className="text-sm text-[#E5E5E5]">{m.title}</span>
                    <Badge tone={m.status === 'delayed' ? 'red' : 'silver'}>
                      {m.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'tasks' && <KanbanBoard projectId={projectId} tasks={tasks} />}

      {tab === 'risks' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-6 w-6 text-[#E63946]" />
              <div>
                <h2 className="text-base font-bold text-white">
                  Project Health Score: {riskData?.healthScore ?? 100}/100
                </h2>
                <p className="text-xs text-[#8E8E8E]">
                  Rule-based explainable risk engine analyzing deadlines, blockers, and workload.
                </p>
              </div>
            </div>
            <Badge
              tone={
                riskData?.overallRisk === 'low'
                  ? 'green'
                  : riskData?.overallRisk === 'medium'
                    ? 'amber'
                    : 'red'
              }
            >
              {riskData?.overallRisk?.toUpperCase()} RISK
            </Badge>
          </Card>

          {(riskData?.factors ?? []).length === 0 ? (
            <Card>
              <p className="text-sm text-emerald-400">
                No active risk factors detected. Keep shipping!
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {riskData.factors.map((f: RiskFactor) => (
                <Card key={f.id} className="space-y-2.5 border-[#E63946]/30">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">{f.title}</h3>
                    <Badge tone={f.severity === 'low' ? 'silver' : 'red'}>
                      {f.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#A0A0A0]">{f.explanation}</p>
                  <p className="rounded bg-[#1E1E1E] p-2 text-xs text-[#C0C0C0]">
                    <strong>Recommended:</strong> {f.recommendation}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'github' && (
        <div className="space-y-4">
          <Card className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GitBranch className="h-5 w-5 text-[#E63946]" />
              <div>
                <h2 className="text-base font-semibold text-white">
                  Project GitHub Contributions
                </h2>
                <p className="text-xs text-[#8E8E8E]">
                  Verified commits, PRs, and reviews synced from connected repositories.
                </p>
              </div>
            </div>
            <Link to="/github">
              <Button variant="secondary" size="sm">
                <Activity className="h-3.5 w-3.5" /> Manage GitHub
              </Button>
            </Link>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {(githubData?.contributions ?? []).map(
              (c: {
                _id: string;
                githubUsername: string;
                commitsCount: number;
                prsMerged: number;
                reviewsCount: number;
                issuesResolved: number;
              }) => (
                <Card key={c._id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-white">
                      @{c.githubUsername}
                    </span>
                    <Badge tone="silver">{c.commitsCount} commits</Badge>
                  </div>
                  <p className="text-xs text-[#8E8E8E]">
                    {c.prsMerged} merged PRs · {c.reviewsCount} code reviews ·{' '}
                    {c.issuesResolved} issues resolved
                  </p>
                </Card>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}
