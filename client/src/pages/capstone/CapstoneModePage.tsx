import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  GraduationCap,
  MessageSquare,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Target,
  BookOpen,
  Layers,
  Code2,
  TestTube2,
  FileCheck2,
  Users,
  Presentation,
  Trophy,
  Upload,
  Send,
  FileUp,
  User,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Badge, Button, Card, EmptyState } from '../../components/ui/Primitives';
import type { Project } from '../../types';

// ─── Phase Icons ─────────────────────────────────────────────────────────────
const PHASE_ICONS = [
  BookOpen, Target, Layers, FileText, Code2,
  TestTube2, FileCheck2, Users, Presentation, Trophy,
];
const PHASE_DESCRIPTIONS = [
  'Survey existing solutions, literature review, identify research gaps.',
  'Define the core problem, scope, objectives and success metrics.',
  'Create WBS, sprint plan, assign roles and set milestones.',
  'Architecture diagrams, database schema, API contracts, wireframes.',
  'Implement features sprint-by-sprint, integrate modules, CI/CD setup.',
  'Unit tests, integration tests, performance & security testing.',
  'API docs, user manual, deployment guide and final report draft.',
  'Mentor review sessions, incorporate feedback, audit checklist.',
  'Prepare slides and demo, dry run with mentor, finalize narrative.',
  'Package deliverables, push final code, submit all documents.',
];

type PhaseStatus = 'not_started' | 'pending' | 'in_progress' | 'pending_review' | 'approved' | 'changes_requested';

interface Submission {
  _id: string;
  content: string;
  fileUrl?: string;
  fileName?: string;
  createdAt: string;
  authorId?: { name?: string; email?: string; role?: string; avatarUrl?: string };
}

interface Phase {
  _id: string;
  phaseNumber: number;
  name: string;
  status: PhaseStatus;
  description?: string;
  notes?: string;
  submissions?: Submission[];
  approvedBy?: { name?: string };
  approvedAt?: string;
}

interface ChecklistItem { key: string; label: string; completed: boolean; }
interface FeedbackEntry {
  _id: string; feedback: string; actionRequired?: string;
  createdAt?: string; mentorId?: { name?: string };
}
interface CapstoneWorkspace {
  phases: Phase[];
  checklist: ChecklistItem[];
  submissionReadiness: { percentage: number };
  feedback: FeedbackEntry[];
}

function statusTone(s: string): 'green' | 'red' | 'blue' | 'silver' | 'amber' {
  if (s === 'approved') return 'green';
  if (s === 'changes_requested') return 'red';
  if (s === 'pending_review') return 'amber';
  if (s === 'in_progress') return 'blue';
  return 'silver';
}
function statusLabel(s: string) {
  const map: Record<string, string> = {
    not_started: 'Not Started',
    in_progress: 'In Progress',
    pending_review: 'Pending Review',
    changes_requested: 'Changes Requested',
    approved: 'Approved',
    pending: 'Pending',
  };
  return map[s] ?? s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function avatarInitials(name?: string) {
  if (!name) return '?';
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

// ─── Phase Submission Panel ───────────────────────────────────────────────────
function PhaseSubmissionPanel({
  phase, projectId, isMentorOrAdmin, canSubmit,
}: {
  phase: Phase; projectId: string; isMentorOrAdmin: boolean; canSubmit: boolean;
}) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [approveNote, setApproveNote] = useState('');
  const [showApproveInput, setShowApproveInput] = useState(false);

  const submissions = phase.submissions ?? [];

  const submitMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/capstone-phases/${phase._id}/submissions`, {
        content: note,
        fileUrl: fileUrl || undefined,
        fileName: fileName || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Update submitted ✓');
      setNote(''); setFileUrl(''); setFileName('');
      void queryClient.invalidateQueries({ queryKey: ['capstone', projectId] });
    },
    onError: () => toast.error('Failed to submit update'),
  });

  const approveMutation = useMutation({
    mutationFn: async (status: string) => {
      await api.patch(`/capstone-phases/${phase._id}/approve`, {
        status,
        feedback: approveNote || undefined,
      });
    },
    onSuccess: (_d, status) => {
      toast.success(status === 'approved' ? 'Phase approved ✓' : 'Changes requested');
      setApproveNote(''); setShowApproveInput(false);
      void queryClient.invalidateQueries({ queryKey: ['capstone', projectId] });
    },
    onError: () => toast.error('Failed to update phase'),
  });

  const markInProgressMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/capstone-phases/${phase._id}/approve`, { status: 'in_progress' });
    },
    onSuccess: () => {
      toast.success('Phase marked as In Progress');
      void queryClient.invalidateQueries({ queryKey: ['capstone', projectId] });
    },
  });

  const markPendingReviewMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/capstone-phases/${phase._id}/approve`, { status: 'pending_review' });
    },
    onSuccess: () => {
      toast.success('Phase submitted for mentor review');
      void queryClient.invalidateQueries({ queryKey: ['capstone', projectId] });
    },
  });

  return (
    <div className="border-t border-[#2D2D2D] px-4 py-4 space-y-4">

      {/* ── Student/Team Lead: Submit update + file ── */}
      {canSubmit && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#C0C0C0] flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5 text-[#E63946]" /> Add Progress Update
          </p>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Describe what you've done in this phase, attach a document link, or paste a Drive/GitHub URL…"
            className="w-full rounded-lg bg-[#171717] border border-[#3E3E3E] p-2.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946] resize-none"
          />
          <div className="flex gap-2">
            <input
              type="url"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="Document URL (Drive / GitHub / Figma…)"
              className="flex-1 rounded-lg bg-[#171717] border border-[#3E3E3E] px-3 py-1.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946]"
            />
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Doc name (optional)"
              className="w-32 rounded-lg bg-[#171717] border border-[#3E3E3E] px-3 py-1.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946]"
            />
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => submitMutation.mutate()}
              loading={submitMutation.isPending}
              disabled={!note.trim() && !fileUrl.trim()}
            >
              <Send className="h-3.5 w-3.5" /> Submit Update
            </Button>
            {phase.status === 'not_started' && (
              <Button size="sm" variant="secondary" onClick={() => markInProgressMutation.mutate()} loading={markInProgressMutation.isPending}>
                <Clock className="h-3.5 w-3.5" /> Start Phase
              </Button>
            )}
            {(phase.status === 'in_progress') && (
              <Button size="sm" variant="secondary" onClick={() => markPendingReviewMutation.mutate()} loading={markPendingReviewMutation.isPending}>
                <FileUp className="h-3.5 w-3.5" /> Submit for Review
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ── Mentor: Approve / Request Changes ── */}
      {isMentorOrAdmin && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#C0C0C0]">Mentor Actions</p>
          {!showApproveInput ? (
            <div className="flex gap-2">
              {phase.status !== 'approved' && (
                <Button size="sm" onClick={() => approveMutation.mutate('approved')} loading={approveMutation.isPending}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Phase
                </Button>
              )}
              {phase.status !== 'changes_requested' && (
                <Button size="sm" variant="secondary" onClick={() => setShowApproveInput(true)}>
                  <RefreshCw className="h-3.5 w-3.5" /> Request Changes
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="Describe what changes are needed…"
                className="w-full rounded-lg bg-[#171717] border border-[#3E3E3E] p-2.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946] resize-none"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => approveMutation.mutate('changes_requested')} loading={approveMutation.isPending}>
                  <Send className="h-3.5 w-3.5" /> Send Feedback
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setShowApproveInput(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Submissions Timeline ── */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#8E8E8E] flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5" /> Team Updates ({submissions.length})
        </p>
        {submissions.length === 0 ? (
          <p className="text-xs text-[#5E5E5E] italic pl-1">No updates submitted yet for this phase.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {submissions.map((s) => (
              <div key={s._id} className="rounded-lg bg-[#171717] border border-[#2D2D2D] p-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-[#E63946]/20 border border-[#E63946]/30 flex items-center justify-center text-[9px] font-bold text-[#E63946]">
                    {avatarInitials(s.authorId?.name)}
                  </div>
                  <span className="text-xs font-semibold text-[#C0C0C0]">{s.authorId?.name ?? 'Team Member'}</span>
                  <Badge tone={s.authorId?.role === 'mentor' ? 'blue' : 'silver'} className="text-[9px] py-0">
                    {s.authorId?.role ?? 'student'}
                  </Badge>
                  <span className="ml-auto text-[10px] text-[#5E5E5E] font-mono">
                    {new Date(s.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
                {s.content && <p className="text-xs text-[#A0A0A0] leading-relaxed pl-8">{s.content}</p>}
                {s.fileUrl && (
                  <a
                    href={s.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pl-8 text-[11px] text-[#E63946] hover:underline"
                  >
                    <FileText className="h-3 w-3" />
                    {s.fileName || 'View Document →'}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Phase Card ───────────────────────────────────────────────────────────────
function PhaseCard({
  phase, expanded, onToggle, isMentorOrAdmin, canSubmit, projectId,
}: {
  phase: Phase; expanded: boolean; onToggle: () => void;
  isMentorOrAdmin: boolean; canSubmit: boolean; projectId: string;
}) {
  const idx = Math.min(phase.phaseNumber - 1, PHASE_ICONS.length - 1);
  const Icon = PHASE_ICONS[idx];
  const desc = phase.description ?? PHASE_DESCRIPTIONS[idx] ?? '';
  const submissionCount = phase.submissions?.length ?? 0;

  return (
    <div className="rounded-xl border border-[#363636] bg-[#1E1E1E] overflow-hidden transition-all">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#252525] transition-colors"
      >
        <span className={`flex-shrink-0 h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold border ${
          phase.status === 'approved' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
          : phase.status === 'pending_review' ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
          : phase.status === 'in_progress' ? 'bg-blue-500/20 border-blue-500/40 text-blue-400'
          : phase.status === 'changes_requested' ? 'bg-[#E63946]/20 border-[#E63946]/40 text-[#E63946]'
          : 'bg-[#2A2A2A] border-[#4A4A4A] text-[#8E8E8E]'
        }`}>
          P{phase.phaseNumber}
        </span>
        <Icon className="h-4 w-4 flex-shrink-0 text-[#8E8E8E]" />
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-[#E5E5E5]">{phase.name}</span>
          {submissionCount > 0 && (
            <span className="ml-2 inline-flex items-center gap-1 text-[10px] text-[#8E8E8E]">
              <FileText className="h-2.5 w-2.5" />{submissionCount} update{submissionCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge tone={statusTone(phase.status) as 'green' | 'red' | 'blue' | 'silver'}>{statusLabel(phase.status)}</Badge>
          {phase.status === 'pending_review' && (
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          )}
          {expanded ? <ChevronDown className="h-4 w-4 text-[#8E8E8E]" /> : <ChevronRight className="h-4 w-4 text-[#8E8E8E]" />}
        </div>
      </button>

      {expanded && (
        <>
          {desc && (
            <div className="px-4 py-2 border-t border-[#2D2D2D]">
              <p className="text-xs text-[#8E8E8E] leading-relaxed">{desc}</p>
            </div>
          )}
          <PhaseSubmissionPanel
            phase={phase}
            projectId={projectId}
            isMentorOrAdmin={isMentorOrAdmin}
            canSubmit={canSubmit}
          />
        </>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function CapstoneModePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [feedbackText, setFeedbackText] = useState('');
  const [expandedPhase, setExpandedPhase] = useState<string | null>(null);

  const { data: projects = [], isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ['projects', 'capstone'],
    queryFn: async () => (await api.get('/projects', { params: { type: 'capstone' } })).data.data,
  });

  const selectedProjectId = searchParams.get('projectId') || projects[0]?._id || '';

  const { data: workspace, isLoading: workspaceLoading } = useQuery<CapstoneWorkspace>({
    queryKey: ['capstone', selectedProjectId],
    queryFn: async () => (await api.get(`/projects/${selectedProjectId}/capstone`)).data.data,
    enabled: Boolean(selectedProjectId),
  });

  const isMentorOrAdmin = user?.role === 'mentor' || user?.role === 'admin';
  const canSubmit = user?.role === 'team_leader' || user?.role === 'student';

  const toggleChecklistMutation = useMutation({
    mutationFn: async (key: string) => {
      if (!workspace) return;
      const updated = workspace.checklist.map((item) =>
        item.key === key ? { ...item, completed: !item.completed } : item,
      );
      await api.patch(`/capstones/${selectedProjectId}/submission-checklist`, { items: updated });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['capstone', selectedProjectId] }),
  });

  const addFeedbackMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/capstones/${selectedProjectId}/feedback`, { feedback: feedbackText, actionRequired: 'none' });
    },
    onSuccess: () => {
      toast.success('Mentor feedback submitted');
      setFeedbackText('');
      void queryClient.invalidateQueries({ queryKey: ['capstone', selectedProjectId] });
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Only mentors can post feedback');
    },
  });

  if (projectsLoading) {
    return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 rounded-full border-2 border-[#E63946] border-t-transparent animate-spin" /></div>;
  }

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-6 w-6 text-[#E63946]" />}
        title="No Capstone Projects"
        description="Create a Capstone-type project from My Projects to unlock the 10-phase academic workflow, Mentor Review portal, and Submission Readiness tracker."
      />
    );
  }

  const phases = workspace?.phases ?? [];
  const approvedCount = phases.filter((p) => p.status === 'approved').length;
  const inProgressCount = phases.filter((p) => p.status === 'in_progress').length;
  const pendingReviewCount = phases.filter((p) => p.status === 'pending_review').length;
  const phasesTotal = phases.length;
  const overallProgress = phasesTotal > 0 ? Math.round((approvedCount / phasesTotal) * 100) : 0;
  const readinessPercent = workspace?.submissionReadiness.percentage ?? 0;
  const checklist = workspace?.checklist ?? [];
  const feedback = workspace?.feedback ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-[#E63946]" />
            Capstone Defense Mode
          </h1>
          <p className="mt-0.5 text-sm text-[#8E8E8E]">
            10-phase workflow · Submit updates & docs · Mentor approval portal
          </p>
        </div>
        <select
          value={selectedProjectId}
          onChange={(e) => setSearchParams({ projectId: e.target.value })}
          className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3.5 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]"
        >
          {projects.map((p) => (
            <option key={p._id} value={p._id}>{p.name} ({p.key})</option>
          ))}
        </select>
      </div>

      {/* Overall Progress Bar */}
      {workspace && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-semibold text-white">Overall Progress</span>
              <span className="text-xs text-[#8E8E8E]">{approvedCount}/{phasesTotal} phases approved</span>
              {pendingReviewCount > 0 && <Badge tone="silver" className="animate-pulse">{pendingReviewCount} awaiting review</Badge>}
              {inProgressCount > 0 && <Badge tone="blue">{inProgressCount} in progress</Badge>}
            </div>
            <span className={`text-lg font-bold font-mono ${overallProgress === 100 ? 'text-emerald-400' : overallProgress >= 50 ? 'text-blue-400' : 'text-[#C0C0C0]'}`}>
              {overallProgress}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#1A1A1A] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${overallProgress}%`,
                background: overallProgress === 100
                  ? 'linear-gradient(90deg,#10b981,#34d399)'
                  : 'linear-gradient(90deg,#E63946,#c0392b)',
              }}
            />
          </div>
        </Card>
      )}

      {/* Main Grid */}
      {workspaceLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="h-8 w-8 rounded-full border-2 border-[#E63946] border-t-transparent animate-spin" />
        </div>
      ) : workspace && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* LEFT: 10 Phases */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold text-white">Academic Project Phases</h2>
              <span className="text-xs text-[#8E8E8E]">
                {isMentorOrAdmin ? 'Review student submissions per phase' : 'Click phase to submit updates & docs'}
              </span>
            </div>
            {phases.length === 0 ? (
              <div className="rounded-xl border border-[#363636] bg-[#1E1E1E] p-6 text-center text-sm text-[#8E8E8E]">
                Phase data initializing…
              </div>
            ) : (
              phases.map((phase) => (
                <PhaseCard
                  key={phase._id}
                  phase={phase}
                  expanded={expandedPhase === phase._id}
                  onToggle={() => setExpandedPhase(expandedPhase === phase._id ? null : phase._id)}
                  isMentorOrAdmin={isMentorOrAdmin}
                  canSubmit={canSubmit}
                  projectId={selectedProjectId}
                />
              ))
            )}
          </div>

          {/* RIGHT: Sidebar */}
          <div className="space-y-5">
            {/* Submission Readiness */}
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Submission Readiness</h2>
                <span className={`text-lg font-bold font-mono ${readinessPercent >= 80 ? 'text-emerald-400' : readinessPercent >= 50 ? 'text-amber-400' : 'text-[#C0C0C0]'}`}>
                  {readinessPercent}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#1A1A1A] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${readinessPercent}%`,
                    background: readinessPercent >= 80 ? 'linear-gradient(90deg,#10b981,#34d399)' : readinessPercent >= 50 ? 'linear-gradient(90deg,#f59e0b,#fbbf24)' : 'linear-gradient(90deg,#E63946,#c0392b)',
                  }}
                />
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {checklist.map((item) => (
                  <label key={item.key} className="flex items-start gap-2.5 rounded-lg bg-[#171717] border border-[#2D2D2D] px-3 py-2 cursor-pointer hover:border-[#3E3E3E]">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleChecklistMutation.mutate(item.key)}
                      className="mt-0.5 accent-[#E63946] flex-shrink-0"
                      disabled={toggleChecklistMutation.isPending}
                    />
                    <span className={`text-xs leading-relaxed ${item.completed ? 'line-through text-[#5E5E5E]' : 'text-[#C0C0C0]'}`}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            </Card>

            {/* Mentor Feedback */}
            <Card className="space-y-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#E63946]" />
                <h2 className="text-sm font-semibold text-white">Mentor Feedback</h2>
              </div>
              {isMentorOrAdmin && (
                <form onSubmit={(e) => { e.preventDefault(); addFeedbackMutation.mutate(); }} className="space-y-2">
                  <textarea
                    rows={3}
                    placeholder="Overall project feedback, comments, next steps…"
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full rounded-lg bg-[#171717] border border-[#3E3E3E] p-2.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946] resize-none"
                    required
                  />
                  <Button type="submit" size="sm" loading={addFeedbackMutation.isPending} disabled={!feedbackText.trim()}>
                    Submit Feedback
                  </Button>
                </form>
              )}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {feedback.length === 0 ? (
                  <div className="rounded-lg bg-[#171717] border border-[#2D2D2D] p-3 text-center">
                    <p className="text-xs text-[#8E8E8E]">No mentor feedback yet.</p>
                  </div>
                ) : (
                  feedback.map((f) => (
                    <div key={f._id} className="rounded-lg bg-[#171717] border border-[#2D2D2D] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <User className="h-3 w-3 text-[#E63946]" />
                          <p className="text-xs font-semibold text-[#C0C0C0]">{f.mentorId?.name ?? 'Mentor'}</p>
                        </div>
                        {f.createdAt && (
                          <span className="text-[10px] text-[#5E5E5E] font-mono">
                            {new Date(f.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#A0A0A0] leading-relaxed">{f.feedback}</p>
                      {f.actionRequired && f.actionRequired !== 'none' && (
                        <Badge tone="red" className="text-[10px]">Action: {f.actionRequired}</Badge>
                      )}
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Phase Summary */}
            <Card className="space-y-3">
              <h2 className="text-sm font-semibold text-white">Phase Summary</h2>
              <div className="space-y-2">
                {[
                  { label: 'Approved', count: approvedCount, color: '#10b981' },
                  { label: 'Pending Review', count: pendingReviewCount, color: '#f59e0b' },
                  { label: 'In Progress', count: inProgressCount, color: '#3b82f6' },
                  { label: 'Changes Requested', count: phases.filter((p) => p.status === 'changes_requested').length, color: '#E63946' },
                  { label: 'Not Started', count: phases.filter((p) => p.status === 'not_started' || p.status === 'pending').length, color: '#4A4A4A' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: row.color }} />
                    <span className="text-xs text-[#A0A0A0] flex-1">{row.label}</span>
                    <span className="text-xs font-bold text-[#E5E5E5] font-mono">{row.count}</span>
                    <div className="w-20 h-1.5 rounded-full bg-[#1A1A1A] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${phasesTotal > 0 ? (row.count / phasesTotal) * 100 : 0}%`, background: row.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
