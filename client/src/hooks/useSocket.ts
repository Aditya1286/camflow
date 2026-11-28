import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuthStore } from '../stores/authStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '/';

let sharedSocket: Socket | null = null;

export function useSocket(projectId?: string) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken) return;

    if (!sharedSocket) {
      sharedSocket = io(SOCKET_URL, {
        auth: { token: accessToken },
        transports: ['websocket', 'polling'],
      });

      sharedSocket.on('notification:new', (notif: { title?: string }) => {
        toast(notif.title || 'New notification', {
          icon: '🔔',
          style: { background: '#2A2A2A', color: '#E5E5E5', border: '1px solid #E63946' },
        });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      });
    }

    if (projectId) {
      sharedSocket.emit('project:join', projectId);

      const refreshProject = () => {
        void queryClient.invalidateQueries({ queryKey: ['project', projectId] });
        void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
        void queryClient.invalidateQueries({ queryKey: ['hackathon', projectId] });
        void queryClient.invalidateQueries({ queryKey: ['capstone', projectId] });
        void queryClient.invalidateQueries({ queryKey: ['github', projectId] });
        void queryClient.invalidateQueries({ queryKey: ['risks', projectId] });
      };

      sharedSocket.on('task:created', refreshProject);
      sharedSocket.on('task:updated', refreshProject);
      sharedSocket.on('task:status_changed', refreshProject);
      sharedSocket.on('task:deleted', refreshProject);
      sharedSocket.on('blocker:created', refreshProject);
      sharedSocket.on('blocker:updated', refreshProject);
      sharedSocket.on('github:synced', refreshProject);
      sharedSocket.on('github:webhook_processed', refreshProject);

      return () => {
        sharedSocket?.emit('project:leave', projectId);
        sharedSocket?.off('task:created', refreshProject);
        sharedSocket?.off('task:updated', refreshProject);
        sharedSocket?.off('task:status_changed', refreshProject);
        sharedSocket?.off('task:deleted', refreshProject);
        sharedSocket?.off('blocker:created', refreshProject);
        sharedSocket?.off('blocker:updated', refreshProject);
        sharedSocket?.off('github:synced', refreshProject);
        sharedSocket?.off('github:webhook_processed', refreshProject);
      };
    }
  }, [accessToken, projectId, queryClient]);
}
