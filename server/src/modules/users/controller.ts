import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { parsePagination, sendPaginated, sendSuccess } from '../../utils/response.js';
import * as usersService from './service.js';
import { syncExternalCodingProfiles } from './externalSync.service.js';
import { BadRequestError } from '../../utils/errors.js';

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const profile = await usersService.getUserProfile(req.user!.id, req.user!.id);
    sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
}

export async function updateMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await usersService.updateMyProfile(req.user!.id, req.body);
    sendSuccess(res, updated, 'Profile updated');
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) {
      throw new BadRequestError('Avatar file is required');
    }
    const updated = await usersService.updateMyAvatar(req.user!.id, req.file);
    sendSuccess(res, updated, 'Avatar updated');
  } catch (err) {
    next(err);
  }
}

export async function updateSkills(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await usersService.updateMySkills(
      req.user!.id,
      req.body.skills,
      req.body.preferredLanguages,
    );
    sendSuccess(res, updated, 'Skills updated');
  } catch (err) {
    next(err);
  }
}

export async function syncProfiles(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await syncExternalCodingProfiles(req.user!.id);
    sendSuccess(res, result, 'External coding profiles synced');
  } catch (err) {
    next(err);
  }
}

export async function getById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const profile = await usersService.getUserProfile(
      String(req.params.userId),
      req.user!.id,
    );
    sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
}

export async function getActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const { items, total } = await usersService.getUserActivity(
      String(req.params.userId),
      page,
      limit,
    );
    sendPaginated(res, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
}

export async function getContributions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await usersService.getUserContributions(String(req.params.userId));
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}
