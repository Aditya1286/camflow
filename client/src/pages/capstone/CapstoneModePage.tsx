import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, GraduationCap, MessageSquare } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Badge, Button, Card, EmptyState } from '../../components/ui/Primitives';
import type { Project } from '../../types';

export function CapstoneModePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [feedbackText, setFeedbackText] = useState('');

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects', 'capstone'],
    queryFn: async () => (await api.get('/projects', { params: { type: 'capstone' } })).data.data,
  });

  const selectedProjectId = searchParams.get('projectId') || projects[0]?._id || '';

  const { data: workspace } = useQuery({
    queryKey: ['capstone', selectedProjectId],
    queryFn: async () => (await api.get(`/projects/${selectedProjectId}/capstone`)).data.data,
    enabled: Boolean(selectedProjectId),
  });

  const toggleChecklistMutation = useMutation({
    mutationFn: async (key: string) => {
      const updated = workspace.checklist.map(
        (item: {
          key: string;
          label: string;
          completed: boolean;
          artifactUrl?: string;
          notes?: string;
        }) => (item.key === key ? { ...item, completed: !item.completed } : item),
      );
      await api.patch(`/capstones/${selectedProjectId}/submission-checklist`, {
        items: updated,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['capstone', selectedProjectId] });
    },
  });

  const approvePhaseMutation = useMutation({
    mutationFn: async ({
      phaseId,
      status,
    }: {
      phaseId: string;
      status: 'approved' | 'changes_requested';
    }) => {
      await api.patch(`/capstone-phases/${phaseId}/approve`, { status });
    },
    onSuccess: () => {
      toast.success('Phase review recorded');
      void queryClient.invalidateQueries({ queryKey: ['capstone', selectedProjectId] });
    },
  });

  const addFeedbackMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/capstones/${selectedProjectId}/feedback`, {
        feedback: feedbackText,
        actionRequired: 'none',
      });
    },
    onSuccess: () => {
      toast.success('Mentor feedback submitted');
      setFeedbackText('');
      void queryClient.invalidateQueries({ queryKey: ['capstone', selectedProjectId] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Only mentors can post mentor feedback';
      toast.error(msg);
    },
  });

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-6 w-6 text-sky-400" />}
        title="No Capstone Projects"
        description="Create a Capstone project from My Projects to access the 10-phase academic workflow and Mentor Review portal."
      />
    );
  }

  const isMentorOrAdmin = user?.role === 'mentor' || user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Capstone Defense Mode</h1>
          <p className="text-sm text-[#8E8E8E]">
            10-phase academic workflow, Mentor approval dashboard, and submission readiness.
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
        <div className="grid gap-6 lg:grid-cols-3">
          {/* 10 Phases */}
          <Card className="lg:col-span-2 space-y-4">
            <h2 className="text-base font-semibold text-white">Academic Project Phases</h2>
            <div className="space-y-2.5">
              {workspace.phases.map(
                (phase: {
                  _id: string;
                  phaseNumber: number;
                  name: string;
                  status: string;
                }) => (
                  <div
                    key={phase._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#1E1E1E] px-4 py-3 border border-[#363636]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-[#E63946]">
                        P{phase.phaseNumber}
                      </span>
                      <span className="text-sm font-medium text-[#E5E5E5]">
                        {phase.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          phase.status === 'approved'
                            ? 'green'
                            : phase.status === 'changes_requested'
                              ? 'red'
                              : 'silver'
                        }
                      >
                        {phase.status.replace('_', ' ')}
                      </Badge>
                      {isMentorOrAdmin && phase.status !== 'approved' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            approvePhaseMutation.mutate({
                              phaseId: phase._id,
                              status: 'approved',
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </Button>
                      )}
                    </div>
                  </div>
                ),
              )}
            </div>
          </Card>

          {/* Submission Checklist & Mentor Feedback */}
          <div className="space-y-6">
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Submission Readiness</h2>
                <Badge tone="blue">{workspace.submissionReadiness.percentage}%</Badge>
              </div>
              <div className="h-2 w-full rounded-full bg-[#1E1E1E] overflow-hidden">
                <div
                  className="h-full bg-[#E63946] transition-all"
                  style={{ width: `${workspace.submissionReadiness.percentage}%` }}
                />
              </div>
              <div className="space-y-1.5">
                {workspace.checklist.map(
                  (item: { key: string; label: string; completed: boolean }) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 rounded-lg bg-[#1E1E1E] px-3 py-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => toggleChecklistMutation.mutate(item.key)}
                        className="accent-[#E63946]"
                      />
                      <span
                        className={`text-xs ${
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

            <Card className="space-y-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#E63946]" />
                <h2 className="text-base font-semibold text-white">Mentor Feedback</h2>
              </div>

              {isMentorOrAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addFeedbackMutation.mutate();
                  }}
                  className="space-y-2"
                >
                  <textarea
                    rows={2}
                    placeholder="Provide academic review feedback..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] p-2.5 text-xs text-[#E5E5E5]"
                    required
                  />
                  <Button type="submit" size="sm" loading={addFeedbackMutation.isPending}>
                    Submit Feedback
                  </Button>
                </form>
              )}

              <div className="space-y-2">
                {workspace.feedback.length === 0 ? (
                  <p className="text-xs text-[#8E8E8E]">No mentor feedback yet.</p>
                ) : (
                  workspace.feedback.map(
                    (f: {
                      _id: string;
                      feedback: string;
                      mentorId?: { name?: string };
                    }) => (
                      <div key={f._id} className="rounded-lg bg-[#1E1E1E] p-3 text-xs">
                        <p className="font-semibold text-[#C0C0C0]">
                          {f.mentorId?.name ?? 'Mentor'}
                        </p>
                        <p className="mt-1 text-[#A0A0A0]">{f.feedback}</p>
                      </div>
                    ),
                  )
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
