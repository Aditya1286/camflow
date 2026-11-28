import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Calendar, Columns3, GitBranch, List, Plus, X } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, Input, Sheet } from '../ui/Primitives';
import type { Task, TaskPriority, TaskStatus } from '../../types';

const COLUMNS: Array<{ key: TaskStatus; label: string }> = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'in_review', label: 'In Review' },
  { key: 'blocked', label: 'Blocked' },
  { key: 'done', label: 'Done' },
];

export function KanbanBoard({
  projectId,
  tasks,
}: {
  projectId: string;
  tasks: Task[];
}) {
  const [view, setView] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newDueDate, setNewDueDate] = useState('');

  const queryClient = useQueryClient();

  const createTaskMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/projects/${projectId}/tasks`, {
        title: newTitle,
        priority: newPriority,
        dueDate: newDueDate || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Task created');
      setShowNewTask(false);
      setNewTitle('');
      void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      void queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    },
  });

  const moveStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: TaskStatus }) => {
      await api.patch(`/tasks/${taskId}/status`, { status });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      void queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async ({ taskId, content }: { taskId: string; content: string }) => {
      await api.post(`/tasks/${taskId}/comments`, { content });
    },
    onSuccess: () => {
      setCommentText('');
      toast.success('Comment posted');
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg bg-[#242424] p-1 border border-[#363636]">
          <button
            onClick={() => setView('kanban')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'kanban' ? 'bg-[#E63946] text-white' : 'text-[#A0A0A0]'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'list' ? 'bg-[#E63946] text-white' : 'text-[#A0A0A0]'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            onClick={() => setView('calendar')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'calendar' ? 'bg-[#E63946] text-white' : 'text-[#A0A0A0]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> Timeline
          </button>
        </div>

        <Button size="sm" onClick={() => setShowNewTask(true)}>
          <Plus className="h-3.5 w-3.5" /> Add Task
        </Button>
      </div>

      {/* Responsive Horizontal-Scroll Kanban on Mobile/Tablet, 6-Col Grid on Desktop */}
      {view === 'kanban' && (
        <div className="flex gap-3 overflow-x-auto pb-3 xl:grid xl:grid-cols-6">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedTaskId) {
                    moveStatusMutation.mutate({
                      taskId: draggedTaskId,
                      status: col.key,
                    });
                    setDraggedTaskId(null);
                  }
                }}
                className="flex min-w-[240px] flex-1 min-h-[340px] flex-col rounded-xl border border-[#363636] bg-[#242424] p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#E5E5E5]">{col.label}</span>
                  <span className="rounded bg-[#2A2A2A] px-1.5 py-0.5 font-mono text-[11px] text-[#8E8E8E]">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colTasks.map((task) => (
                    <div
                      key={task._id}
                      draggable
                      onDragStart={() => setDraggedTaskId(task._id)}
                      onClick={() => setSelectedTask(task)}
                      className="cursor-pointer rounded-lg border border-[#3A3A3A] bg-[#2A2A2A] p-3 hover:border-[#E63946]/60 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] text-[#E63946]">
                          {task.taskKey}
                        </span>
                        <Badge
                          tone={
                            task.priority === 'urgent' || task.priority === 'high'
                              ? 'red'
                              : 'silver'
                          }
                        >
                          {task.priority}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-[#E5E5E5]">
                        {task.title}
                      </p>
                      {task.githubBranch && (
                        <div className="mt-2 flex items-center gap-1 text-[10px] font-mono text-[#8E8E8E]">
                          <GitBranch className="h-3 w-3" /> {task.githubBranch}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'list' && (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[#363636] bg-[#242424] text-xs uppercase text-[#8E8E8E]">
              <tr>
                <th className="px-4 py-2.5">Key</th>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#363636]">
              {tasks.map((t) => (
                <tr
                  key={t._id}
                  onClick={() => setSelectedTask(t)}
                  className="cursor-pointer hover:bg-[#303030]"
                >
                  <td className="px-4 py-2.5 font-mono text-xs text-[#E63946]">
                    {t.taskKey}
                  </td>
                  <td className="px-4 py-2.5 text-[#E5E5E5]">{t.title}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={t.priority === 'urgent' ? 'red' : 'silver'}>
                      {t.priority}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs capitalize">
                    {t.status.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#8E8E8E]">
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {view === 'calendar' && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Upcoming Task Timeline</h3>
          <div className="space-y-2">
            {tasks
              .slice()
              .sort(
                (a, b) =>
                  new Date(a.dueDate || a.createdAt).getTime() -
                  new Date(b.dueDate || b.createdAt).getTime(),
              )
              .map((t) => (
                <div
                  key={t._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1E1E1E] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-[#E63946]">{t.taskKey}</span>
                    <span className="text-xs text-[#E5E5E5]">{t.title}</span>
                  </div>
                  <span className="font-mono text-xs text-[#8E8E8E]">
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'Unscheduled'}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Create Task Modal */}
      {showNewTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">New Task</h3>
              <button
                onClick={() => setShowNewTask(false)}
                className="text-[#8E8E8E] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTaskMutation.mutate();
              }}
              className="space-y-3"
            >
              <Input
                label="Task Title"
                placeholder="Implement OAuth callback handler"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#C0C0C0]">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3 py-2 text-sm text-[#E5E5E5]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <Input
                  label="Due Date"
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowNewTask(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={createTaskMutation.isPending}>
                  Create Task
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Task Detail Drawer (shadcn Sheet) */}
      <Sheet
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        side="right"
        title={selectedTask?.taskKey}
        description="Task details, status, and activity comments"
      >
        {selectedTask && (
          <div className="p-5 space-y-5">
            <h2 className="text-lg font-bold text-white">{selectedTask.title}</h2>
            <p className="text-sm text-[#A0A0A0]">
              {selectedTask.description || 'No description provided.'}
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#C0C0C0]">Status</label>
              <select
                value={selectedTask.status}
                onChange={(e) => {
                  const status = e.target.value as TaskStatus;
                  moveStatusMutation.mutate({ taskId: selectedTask._id, status });
                  setSelectedTask({ ...selectedTask, status });
                }}
                className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3 py-2 text-sm text-[#E5E5E5]"
              >
                {COLUMNS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-[#363636] pt-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E8E8E]">
                Add Comment
              </h3>
              <div className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write an update..."
                  className="flex-1 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3 py-1.5 text-sm text-[#E5E5E5]"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (commentText.trim()) {
                      commentMutation.mutate({
                        taskId: selectedTask._id,
                        content: commentText,
                      });
                    }
                  }}
                >
                  Post
                </Button>
              </div>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
