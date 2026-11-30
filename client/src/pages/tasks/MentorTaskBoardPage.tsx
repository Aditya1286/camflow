import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ClipboardList, MessageSquare, Send, X,
  AlertCircle, Clock, Flag, ChevronDown, User,
  CheckCircle2, Circle, Loader2,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Badge, Button, Card, EmptyState } from '../../components/ui/Primitives';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Assignee { _id?: string; id?: string; name?: string; email?: string; avatarUrl?: string; role?: string; }
interface Project { _id?: string; id?: string; name?: string; key?: string; type?: string; }
interface Comment {
  _id: string; content: string; createdAt: string;
  authorId?: { name?: string; role?: string; avatarUrl?: string };
}
interface Task {
  _id: string; title: string; taskKey: string; status: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  dueDate?: string; description?: string;
  assignees?: Assignee[];
  projectId?: Project;
  commentCount?: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const COLUMNS: { key: string; label: string; color: string }[] = [
  { key: 'todo',        label: 'To Do',       color: '#4A4A4A' },
  { key: 'in_progress', label: 'In Progress',  color: '#3b82f6' },
  { key: 'in_review',  label: 'In Review',    color: '#f59e0b' },
  { key: 'done',       label: 'Done',         color: '#10b981' },
];

function priorityStyle(p: string) {
  if (p === 'critical') return 'text-[#E63946] bg-[#E63946]/15 border-[#E63946]/30';
  if (p === 'high')     return 'text-orange-400 bg-orange-500/15 border-orange-500/30';
  if (p === 'medium')   return 'text-amber-400 bg-amber-500/15 border-amber-500/30';
  return 'text-[#8E8E8E] bg-[#2A2A2A] border-[#3E3E3E]';
}

function avatarInitials(name?: string) {
  if (!name) return '?';
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function isOverdue(dueDate?: string) {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onClick }: { task: Task; onClick: () => void }) {
  const overdue = isOverdue(task.dueDate) && task.status !== 'done';
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-xl bg-[#1E1E1E] border border-[#363636] p-3.5 space-y-2.5 hover:border-[#E63946]/50 hover:bg-[#222222] transition-all group"
    >
      {/* Priority + Key */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono text-[#8E8E8E]">{task.taskKey}</span>
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityStyle(task.priority)}`}>
          <Flag className="h-2.5 w-2.5" />{task.priority}
        </span>
      </div>

      {/* Title */}
      <p className="text-sm font-medium text-[#E5E5E5] leading-snug group-hover:text-white line-clamp-2">
        {task.title}
      </p>

      {/* Project badge */}
      {task.projectId && (
        <span className="inline-flex items-center gap-1 text-[10px] text-[#8E8E8E] bg-[#2A2A2A] border border-[#3A3A3A] rounded-full px-2 py-0.5">
          {(task.projectId as Project).key ?? 'Project'}
        </span>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        {/* Assignees */}
        <div className="flex -space-x-1.5">
          {(task.assignees ?? []).slice(0, 3).map((a, i) => (
            <div
              key={a._id ?? a.id ?? i}
              title={a.name}
              className="h-6 w-6 rounded-full bg-[#E63946]/20 border-2 border-[#1E1E1E] flex items-center justify-center text-[9px] font-bold text-[#E63946]"
            >
              {avatarInitials(a.name)}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {task.commentCount != null && task.commentCount > 0 && (
            <span className="flex items-center gap-0.5 text-[10px] text-[#8E8E8E]">
              <MessageSquare className="h-3 w-3" />{task.commentCount}
            </span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-1 text-[10px] font-mono ${overdue ? 'text-[#E63946]' : 'text-[#8E8E8E]'}`}>
              {overdue && <AlertCircle className="h-3 w-3" />}
              <Clock className="h-3 w-3" />
              {new Date(task.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── Task Detail Drawer ───────────────────────────────────────────────────────
function TaskDetailDrawer({ task, onClose }: { task: Task; onClose: () => void }) {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState('');

  const { data: comments = [], isLoading: commentsLoading } = useQuery<Comment[]>({
    queryKey: ['mentor-task-comments', task._id],
    queryFn: async () => (await api.get(`/tasks/${task._id}/mentor-comments`)).data.data,
  });

  const addCommentMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/tasks/${task._id}/comments`, { content: commentText });
    },
    onSuccess: () => {
      toast.success('Comment added');
      setCommentText('');
      void queryClient.invalidateQueries({ queryKey: ['mentor-task-comments', task._id] });
      void queryClient.invalidateQueries({ queryKey: ['mentor-tasks'] });
    },
    onError: () => toast.error('Failed to add comment'),
  });

  const overdue = isOverdue(task.dueDate) && task.status !== 'done';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative flex flex-col w-full max-w-lg bg-[#171717] border-l border-[#2D2D2D] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#2D2D2D] bg-[#1A1A1A]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-[#8E8E8E] bg-[#2A2A2A] px-2 py-0.5 rounded">
                {task.taskKey}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityStyle(task.priority)}`}>
                <Flag className="h-2.5 w-2.5" />{task.priority}
              </span>
              <Badge
                tone={task.status === 'done' ? 'green' : task.status === 'in_review' ? 'silver' : task.status === 'in_progress' ? 'blue' : 'silver'}
              >
                {task.status.replace(/_/g, ' ')}
              </Badge>
            </div>
            <h2 className="text-base font-semibold text-white leading-snug">{task.title}</h2>
          </div>
          <button onClick={onClose} className="mt-0.5 p-1.5 rounded-lg hover:bg-[#2A2A2A] text-[#8E8E8E] hover:text-white transition-colors flex-shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#1E1E1E] border border-[#2D2D2D] p-3">
              <p className="text-[10px] text-[#8E8E8E] mb-1">Project</p>
              <p className="text-xs font-semibold text-[#E5E5E5]">
                {(task.projectId as Project)?.name ?? 'Unknown'}
              </p>
            </div>
            <div className="rounded-lg bg-[#1E1E1E] border border-[#2D2D2D] p-3">
              <p className="text-[10px] text-[#8E8E8E] mb-1">Due Date</p>
              <p className={`text-xs font-semibold ${overdue ? 'text-[#E63946]' : 'text-[#E5E5E5]'}`}>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                  : '—'}
                {overdue && <span className="ml-1 text-[10px]">(overdue)</span>}
              </p>
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <div className="rounded-lg bg-[#1E1E1E] border border-[#2D2D2D] p-3">
              <p className="text-[10px] text-[#8E8E8E] mb-1.5">Description</p>
              <p className="text-xs text-[#A0A0A0] leading-relaxed whitespace-pre-wrap">{task.description}</p>
            </div>
          )}

          {/* Assignees */}
          <div>
            <p className="text-xs font-semibold text-[#8E8E8E] mb-2 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" /> Assigned To
            </p>
            <div className="space-y-1.5">
              {(task.assignees ?? []).length === 0 ? (
                <p className="text-xs text-[#5E5E5E] italic">No assignees</p>
              ) : (
                (task.assignees ?? []).map((a, i) => (
                  <div key={a._id ?? a.id ?? i} className="flex items-center gap-2.5 rounded-lg bg-[#1E1E1E] border border-[#2D2D2D] px-3 py-2">
                    <div className="h-7 w-7 rounded-full bg-[#E63946]/20 border border-[#E63946]/30 flex items-center justify-center text-[11px] font-bold text-[#E63946] flex-shrink-0">
                      {avatarInitials(a.name)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#C0C0C0]">{a.name ?? 'Unknown'}</p>
                      <p className="text-[10px] text-[#8E8E8E]">{a.email}</p>
                    </div>
                    <Badge tone="silver" className="ml-auto text-[10px]">{a.role}</Badge>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Comments */}
          <div>
            <p className="text-xs font-semibold text-[#8E8E8E] mb-2 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-[#E63946]" />
              Discussion & Mentor Notes ({comments.length})
            </p>

            {commentsLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-[#E63946]" />
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 mb-3">
                {comments.length === 0 ? (
                  <div className="rounded-lg bg-[#1E1E1E] border border-[#2D2D2D] p-4 text-center">
                    <MessageSquare className="h-5 w-5 text-[#5E5E5E] mx-auto mb-1" />
                    <p className="text-xs text-[#8E8E8E]">No comments yet. Be the first to review!</p>
                  </div>
                ) : (
                  comments.map((c) => {
                    const isMentorComment = c.authorId?.role === 'mentor' || c.authorId?.role === 'admin';
                    return (
                      <div
                        key={c._id}
                        className={`rounded-lg p-3 space-y-1.5 ${
                          isMentorComment
                            ? 'bg-[#E63946]/8 border border-[#E63946]/20'
                            : 'bg-[#1E1E1E] border border-[#2D2D2D]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 ${
                              isMentorComment
                                ? 'bg-[#E63946]/30 border border-[#E63946]/40 text-[#E63946]'
                                : 'bg-[#2A2A2A] border border-[#4A4A4A] text-[#C0C0C0]'
                            }`}>
                              {avatarInitials(c.authorId?.name)}
                            </div>
                            <span className="text-[11px] font-semibold text-[#C0C0C0]">{c.authorId?.name ?? 'User'}</span>
                            {isMentorComment && (
                              <Badge tone="red" className="text-[9px] py-0">Mentor</Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-[#5E5E5E] font-mono">
                            {new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </span>
                        </div>
                        <p className="text-xs text-[#A0A0A0] leading-relaxed pl-8 whitespace-pre-wrap">{c.content}</p>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Add Comment (mentor can always comment; anyone in team can too) */}
            <form
              onSubmit={(e) => { e.preventDefault(); if (commentText.trim()) addCommentMutation.mutate(); }}
              className="space-y-2"
            >
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  user?.role === 'mentor' || user?.role === 'admin'
                    ? 'Write mentor review comment, improvement suggestion, or approval note…'
                    : 'Write a comment or progress update…'
                }
                className="w-full rounded-lg bg-[#1A1A1A] border border-[#3E3E3E] p-2.5 text-xs text-[#E5E5E5] placeholder:text-[#5E5E5E] focus:outline-none focus:border-[#E63946] resize-none"
              />
              <Button
                type="submit"
                size="sm"
                loading={addCommentMutation.isPending}
                disabled={!commentText.trim()}
              >
                <Send className="h-3.5 w-3.5" />
                {user?.role === 'mentor' || user?.role === 'admin' ? 'Post Mentor Comment' : 'Post Comment'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function MentorTaskBoardPage() {
  const user = useAuthStore((s) => s.user);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterProject, setFilterProject] = useState('');

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['mentor-tasks'],
    queryFn: async () => (await api.get('/tasks/mentor-board')).data.data,
  });

  // Unique projects for filter
  const projects = Array.from(
    new Map(
      tasks
        .filter((t) => t.projectId)
        .map((t) => [
          (t.projectId as Project)?._id ?? (t.projectId as Project)?.id ?? '',
          (t.projectId as Project)?.name ?? '',
        ]),
    ).entries(),
  ).map(([id, name]) => ({ id, name }));

  const filteredTasks = filterProject
    ? tasks.filter(
        (t) =>
          (t.projectId as Project)?._id === filterProject ||
          (t.projectId as Project)?.id === filterProject,
      )
    : tasks;

  // Group by status
  const grouped = Object.fromEntries(
    COLUMNS.map((col) => [col.key, filteredTasks.filter((t) => t.status === col.key)]),
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 rounded-full border-2 border-[#E63946] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-[#E63946]" />
            Team Task Board
          </h1>
          <p className="mt-0.5 text-sm text-[#8E8E8E]">
            All tasks across your mentored projects · Review progress · Add improvement comments
          </p>
        </div>

        {/* Project filter */}
        {projects.length > 0 && (
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3.5 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]"
          >
            <option value="">All Projects ({tasks.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {COLUMNS.map((col) => {
          const count = grouped[col.key]?.length ?? 0;
          return (
            <Card key={col.key} className="p-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${col.color}20`, border: `1px solid ${col.color}40` }}>
                {col.key === 'done' ? <CheckCircle2 className="h-4 w-4" style={{ color: col.color }} />
                 : col.key === 'in_progress' ? <Loader2 className="h-4 w-4" style={{ color: col.color }} />
                 : col.key === 'in_review' ? <MessageSquare className="h-4 w-4" style={{ color: col.color }} />
                 : <Circle className="h-4 w-4" style={{ color: col.color }} />}
              </div>
              <div>
                <p className="text-xl font-bold text-white font-mono">{count}</p>
                <p className="text-[11px] text-[#8E8E8E]">{col.label}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Kanban Board */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6 text-[#8E8E8E]" />}
          title="No tasks yet"
          description="Tasks assigned to your team members will appear here. Ask your team to create tasks from their projects."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto">
          {COLUMNS.map((col) => {
            const colTasks = grouped[col.key] ?? [];
            return (
              <div key={col.key} className="flex flex-col min-w-[260px]">
                {/* Column Header */}
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: col.color }} />
                  <span className="text-xs font-semibold text-[#C0C0C0]">{col.label}</span>
                  <span className="ml-auto text-[11px] font-mono text-[#8E8E8E] bg-[#2A2A2A] border border-[#3A3A3A] px-2 py-0.5 rounded-full">
                    {colTasks.length}
                  </span>
                </div>

                {/* Task Cards */}
                <div className="space-y-3 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#2D2D2D] p-4 text-center">
                      <p className="text-xs text-[#5E5E5E]">No tasks</p>
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <TaskCard key={task._id} task={task} onClick={() => setSelectedTask(task)} />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Detail Drawer */}
      {selectedTask && (
        <TaskDetailDrawer task={selectedTask} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
