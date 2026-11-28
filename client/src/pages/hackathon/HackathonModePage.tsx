import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertOctagon, CheckCircle2, Flame, Timer } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, EmptyState, Input } from '../../components/ui/Primitives';
import type { Milestone, Project } from '../../types';

export function HackathonModePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects', 'hackathon'],
    queryFn: async () => (await api.get('/projects', { params: { type: 'hackathon' } })).data.data,
  });

  const selectedProjectId = searchParams.get('projectId') || projects[0]?._id || '';

  const { data: workspace } = useQuery({
    queryKey: ['hackathon', selectedProjectId],
    queryFn: async () => (await api.get(`/projects/${selectedProjectId}/hackathon`)).data.data,
    enabled: Boolean(selectedProjectId),
  });

  // Live server-synced countdown
  const [remaining, setRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const targetMs = workspace?.countdown?.targetTimestamp;
    const serverOffset = workspace?.countdown?.serverTimestamp
      ? workspace.countdown.serverTimestamp - Date.now()
      : 0;
    if (!targetMs) return;

    const tick = () => {
      const diff = Math.max(0, targetMs - (Date.now() + serverOffset));
      const sec = Math.floor(diff / 1000);
      setRemaining({
        days: Math.floor(sec / 86400),
        hours: Math.floor((sec % 86400) / 3600),
        minutes: Math.floor((sec % 3600) / 60),
        seconds: sec % 60,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [workspace?.countdown?.targetTimestamp, workspace?.countdown?.serverTimestamp]);

  const [blockerTitle, setBlockerTitle] = useState('');
  const [blockerDesc, setBlockerDesc] = useState('');
  const [blockerSeverity, setBlockerSeverity] = useState<'high' | 'critical'>('critical');

  const raiseBlockerMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/hackathons/${workspace.hackathon._id}/blockers`, {
        title: blockerTitle,
        description: blockerDesc,
        severity: blockerSeverity,
      });
    },
    onSuccess: () => {
      toast.success('Emergency blocker raised and team notified!');
      setBlockerTitle('');
      setBlockerDesc('');
      void queryClient.invalidateQueries({ queryKey: ['hackathon', selectedProjectId] });
    },
  });

  const resolveBlockerMutation = useMutation({
    mutationFn: async (blockerId: string) => {
      await api.patch(`/blockers/${blockerId}`, { status: 'resolved' });
    },
    onSuccess: () => {
      toast.success('Blocker resolved');
      void queryClient.invalidateQueries({ queryKey: ['hackathon', selectedProjectId] });
    },
  });

  const toggleReadinessMutation = useMutation({
    mutationFn: async (key: string) => {
      const updated = workspace.hackathon.demoReadinessChecklist.map(
        (item: { key: string; label: string; completed: boolean }) =>
          item.key === key ? { ...item, completed: !item.completed } : item,
      );
      await api.patch(`/hackathons/${workspace.hackathon._id}`, {
        demoReadinessChecklist: updated,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['hackathon', selectedProjectId] });
    },
  });

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<Flame className="h-6 w-6 text-[#E63946]" />}
        title="No Hackathon Projects"
        description="Create a Hackathon project from My Projects to unlock the live sprint timer, 9 milestones, and emergency blocker system."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Hackathon Mode</h1>
          <p className="text-sm text-[#8E8E8E]">
            Server-synced sprint countdown, emergency blockers, and demo readiness.
          </p>
        </div>

        <select
          value={selectedProjectId}
          onChange={(e) => setSearchParams({ projectId: e.target.value })}
          className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3.5 py-2 text-sm text-[#E5E5E5]"
        >
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name} ({p.key})
            </option>
          ))}
        </select>
      </div>

      {workspace && (
        <>
          {/* Live Countdown */}
          <Card className="border-[#E63946]/50 bg-gradient-to-r from-[#2A2A2A] to-[#242424]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Timer className="h-6 w-6 text-[#E63946]" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    {workspace.hackathon.eventName}
                  </h2>
                  <p className="text-xs text-[#8E8E8E]">
                    {workspace.hackathon.durationHours}-Hour Sprint · Submission Countdown
                  </p>
                </div>
              </div>
              <div className="flex gap-3 font-mono">
                {[
                  { label: 'DAYS', val: remaining.days },
                  { label: 'HRS', val: remaining.hours },
                  { label: 'MIN', val: remaining.minutes },
                  { label: 'SEC', val: remaining.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-lg bg-[#1E1E1E] border border-[#3A3A3A] px-3.5 py-2 text-center min-w-[64px]"
                  >
                    <div className="text-xl font-bold text-[#E63946]">
                      {String(unit.val).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] text-[#8E8E8E]">{unit.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Demo Readiness Checklist */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Demo Readiness</h2>
                <Badge tone="red">{workspace.readiness.percentage}% Ready</Badge>
              </div>
              <div className="h-2 w-full rounded-full bg-[#1E1E1E] overflow-hidden">
                <div
                  className="h-full bg-[#E63946] transition-all"
                  style={{ width: `${workspace.readiness.percentage}%` }}
                />
              </div>
              <div className="space-y-2">
                {workspace.hackathon.demoReadinessChecklist.map(
                  (item: { key: string; label: string; completed: boolean }) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 rounded-lg bg-[#1E1E1E] px-3 py-2 cursor-pointer hover:bg-[#303030]"
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => toggleReadinessMutation.mutate(item.key)}
                        className="accent-[#E63946]"
                      />
                      <span
                        className={`text-sm ${
                          item.completed ? 'line-through text-[#757575]' : 'text-[#E5E5E5]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </label>
                  ),
                )}
              </div>
            </Card>

            {/* Emergency Blocker System */}
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-5 w-5 text-[#E63946]" />
                <h2 className="text-base font-semibold text-white">
                  Emergency Blocker System
                </h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  raiseBlockerMutation.mutate();
                }}
                className="space-y-2.5 rounded-lg bg-[#1E1E1E] p-3 border border-[#363636]"
              >
                <Input
                  placeholder="Blocker title (e.g., CORS failure on prod)"
                  value={blockerTitle}
                  onChange={(e) => setBlockerTitle(e.target.value)}
                  required
                />
                <Input
                  placeholder="Describe the issue..."
                  value={blockerDesc}
                  onChange={(e) => setBlockerDesc(e.target.value)}
                  required
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={blockerSeverity}
                    onChange={(e) =>
                      setBlockerSeverity(e.target.value as 'high' | 'critical')
                    }
                    className="rounded bg-[#2A2A2A] border border-[#3E3E3E] px-2.5 py-1.5 text-xs text-[#E5E5E5]"
                  >
                    <option value="high">High Severity</option>
                    <option value="critical">Critical Severity</option>
                  </select>
                  <Button type="submit" size="sm" loading={raiseBlockerMutation.isPending}>
                    Raise Blocker
                  </Button>
                </div>
              </form>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {workspace.blockers.map(
                  (b: {
                    _id: string;
                    title: string;
                    description: string;
                    severity: string;
                    status: string;
                  }) => (
                    <div
                      key={b._id}
                      className="flex items-start justify-between gap-3 rounded-lg bg-[#1E1E1E] p-3 border border-[#363636]"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone={b.status === 'resolved' ? 'green' : 'red'}>
                            {b.severity} · {b.status}
                          </Badge>
                          <span className="text-sm font-medium text-white">{b.title}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#8E8E8E]">{b.description}</p>
                      </div>
                      {b.status !== 'resolved' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => resolveBlockerMutation.mutate(b._id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                        </Button>
                      )}
                    </div>
                  ),
                )}
              </div>
            </Card>
          </div>

          {/* 9 Default Hackathon Milestones */}
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-white">Hackathon Sprint Milestones</h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {workspace.milestones.map((m: Milestone) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between rounded-lg bg-[#1E1E1E] px-3 py-2.5 border border-[#363636]"
                >
                  <span className="text-xs font-medium text-[#E5E5E5]">
                    {m.order}. {m.title}
                  </span>
                  <Badge tone={m.status === 'completed' ? 'green' : 'silver'}>
                    {m.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
