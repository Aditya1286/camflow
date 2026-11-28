import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { parsePagination, sendSuccess } from '../../utils/response.js';
import * as notificationService from './service.js';

export async function list(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await notificationService.listNotifications(
      req.user!.id,
      page,
      limit,
      unreadOnly,
    );
    res.status(200).json({
      success: true,
      data: result.items,
      meta: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
        unreadCount: result.unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function markRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await notificationService.markAsRead(
      String(req.params.notificationId),
      req.user!.id,
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await notificationService.markAllAsRead(req.user!.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function remove(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await notificationService.deleteNotification(
      String(req.params.notificationId),
      req.user!.id,
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
