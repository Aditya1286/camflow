import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as milestonesService from './service.js';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const milestone = await milestonesService.createMilestone(
      String(req.params.projectId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, milestone, 'Milestone created', 201);
  } catch (err) {
    next(err);
  }
}

export async function list(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const milestones = await milestonesService.listMilestones(
      String(req.params.projectId),
    );
    sendSuccess(res, milestones);
  } catch (err) {
    next(err);
  }
}

export async function update(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await milestonesService.updateMilestone(
      String(req.params.milestoneId),
      req.user!.id,
      req.user!.role,
      req.body,
    );
    sendSuccess(res, updated, 'Milestone updated');
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await milestonesService.updateMilestoneStatus(
      String(req.params.milestoneId),
      req.user!.id,
      req.user!.role,
      req.body.status,
    );
    sendSuccess(res, updated, 'Milestone status updated');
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
    const result = await milestonesService.deleteMilestone(
      String(req.params.milestoneId),
      req.user!.id,
      req.user!.role,
    );
    sendSuccess(res, result, 'Milestone deleted');
  } catch (err) {
    next(err);
  }
}
