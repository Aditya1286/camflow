import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckSquare, Search } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Card, EmptyState } from '../../components/ui/Primitives';
import type { Task, TaskStatus } from '../../types';

export function MyTasksPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['my-tasks', statusFilter],
    queryFn: async () => {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await api.get('/tasks/my', { params });
      return res.data.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: TaskStatus }) => {
      await api.patch(`/tasks/${taskId}/status`, { status });
    },
    onSuccess: () => {
      toast.success('Task updated');
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const filtered = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.taskKey.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Tasks</h1>
        <p className="text-sm text-[#8E8E8E]">
          All tasks assigned to you across your active projects.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#757575]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by task key or title..."
            className="w-full rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] pl-9 pr-3 py-2 text-sm text-[#E5E5E5] focus:border-[#E63946] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3 py-2 text-sm text-[#C0C0C0]"
        >
          <option value="">All Statuses</option>
          <option value="backlog">Backlog</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="blocked">Blocked</option>
          <option value="done">Done</option>
        </select>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-xl bg-[#2A2A2A] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="No assigned tasks"
          description="Tasks assigned to you in any project will appear here."
        />
      ) : (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#363636] bg-[#242424] text-xs uppercase text-[#8E8E8E]">
              <tr>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#363636]">
              {filtered.map((task) => {
                const proj =
                  typeof task.projectId === 'object' ? task.projectId : undefined;
                return (
                  <tr key={task._id} className="hover:bg-[#303030]">
                    <td className="px-4 py-3 font-mono text-xs text-[#E63946]">
                      {task.taskKey}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#E5E5E5]">{task.title}</td>
                    <td className="px-4 py-3 text-xs text-[#A0A0A0]">
                      {proj?.name ?? 'Project'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          task.priority === 'urgent' || task.priority === 'high'
                            ? 'red'
                            : 'silver'
                        }
                      >
                        {task.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          statusMutation.mutate({
                            taskId: task._id,
                            status: e.target.value as TaskStatus,
                          })
                        }
                        className="rounded bg-[#1E1E1E] border border-[#3E3E3E] px-2 py-1 text-xs text-[#E5E5E5]"
                      >
                        <option value="backlog">Backlog</option>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="in_review">In Review</option>
                        <option value="blocked">Blocked</option>
                        <option value="done">Done</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
