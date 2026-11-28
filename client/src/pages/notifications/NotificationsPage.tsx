import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, EmptyState } from '../../components/ui/Primitives';
import type { NotificationItem } from '../../types';

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const markAllMutation = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/notifications/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-[#8E8E8E]">
            Real-time alerts for tasks, blockers, GitHub activity, and mentor reviews.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => markAllMutation.mutate()}
          disabled={notifications.length === 0}
        >
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </Button>
      </div>

      {isLoading ? (
        <div className="h-40 rounded-xl bg-[#2A2A2A] animate-pulse" />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="All caught up"
          description="You have no notifications right now."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card
              key={n._id}
              className={`flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-l-4 border-l-[#E63946]' : 'opacity-80'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={!n.isRead ? 'red' : 'silver'}>
                    {n.type.replace('_', ' ')}
                  </Badge>
                  <span className="text-sm font-semibold text-white">{n.title}</span>
                </div>
                <p className="mt-1 text-xs text-[#A0A0A0]">{n.message}</p>
                <p className="mt-1 text-[11px] text-[#757575]">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {!n.isRead && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => markReadMutation.mutate(n._id)}
                  >
                    Mark read
                  </Button>
                )}
                <button
                  onClick={() => deleteMutation.mutate(n._id)}
                  className="rounded p-1.5 text-[#757575] hover:text-[#E63946] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
