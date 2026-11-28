import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as hackathonService from './service.js';

export async function init(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const hackathon = await hackathonService.initHackathonWorkspace(
      String(req.params.projectId),
      req.body,
    );
    sendSuccess(res, hackathon, 'Hackathon workspace initialized', 201);
  } catch (err) {
    next(err);
  }
}

export async function getByProject(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hackathonService.getHackathonWorkspace(
      String(req.params.projectId),
    );
    sendSuccess(res, data);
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
    const updated = await hackathonService.updateHackathon(
      String(req.params.hackathonId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, updated, 'Hackathon updated');
  } catch (err) {
    next(err);
  }
}

export async function countdown(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hackathonService.getCountdown(String(req.params.hackathonId));
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function readiness(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hackathonService.getReadiness(String(req.params.hackathonId));
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function createBlocker(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const blocker = await hackathonService.raiseBlocker(
      String(req.params.hackathonId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, blocker, 'Emergency blocker raised', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateBlocker(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const blocker = await hackathonService.updateBlocker(
      String(req.params.blockerId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, blocker, 'Blocker updated');
  } catch (err) {
    next(err);
  }
}
