import { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { ProjectMemberModel } from '../modules/projects/member.model.js';

let ioInstance: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      next(new Error('Authentication required'));
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      socket.data.user = { id: payload.sub, email: payload.email, role: payload.role };
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  ioInstance.on('connection', (socket: Socket) => {
    const userId = socket.data.user?.id as string | undefined;
    if (userId) {
      void socket.join(`user:${userId}`);
    }

    socket.on('project:join', async (projectId: string) => {
      if (!userId || !projectId) return;
      const membership = await ProjectMemberModel.findOne({ projectId, userId }).lean();
      if (membership || socket.data.user?.role === 'admin') {
        await socket.join(`project:${projectId}`);
      }
    });

    socket.on('project:leave', async (projectId: string) => {
      if (projectId) {
        await socket.leave(`project:${projectId}`);
      }
    });
  });

  return ioInstance;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export function emitToProject(projectId: string, event: string, payload: unknown): void {
  ioInstance?.to(`project:${projectId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  ioInstance?.to(`user:${userId}`).emit(event, payload);
}
