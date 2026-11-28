import { NotificationModel, NotificationType } from './model.js';
import { emitToUser } from '../../sockets/index.js';
import { NotFoundError } from '../../utils/errors.js';

export async function createNotification(params: {
  userId: string;
  projectId?: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) {
  const notification = await NotificationModel.create(params);
  emitToUser(params.userId, 'notification:new', notification);
  return notification;
}

export async function listNotifications(
  userId: string,
  page: number,
  limit: number,
  unreadOnly = false,
) {
  const filter: Record<string, unknown> = { userId };
  if (unreadOnly) filter.isRead = false;

  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    NotificationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    NotificationModel.countDocuments(filter),
    NotificationModel.countDocuments({ userId, isRead: false }),
  ]);

  return { items, total, unreadCount };
}

export async function markAsRead(notificationId: string, userId: string) {
  const updated = await NotificationModel.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true, readAt: new Date() },
    { new: true },
  );
  if (!updated) throw new NotFoundError('Notification not found');
  return updated;
}

export async function markAllAsRead(userId: string) {
  await NotificationModel.updateMany(
    { userId, isRead: false },
    { isRead: true, readAt: new Date() },
  );
  return { markedAll: true };
}

export async function deleteNotification(notificationId: string, userId: string) {
  const deleted = await NotificationModel.findOneAndDelete({ _id: notificationId, userId });
  if (!deleted) throw new NotFoundError('Notification not found');
  return { deleted: true };
}
