import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as capstoneService from './service.js';

export async function init(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await capstoneService.initCapstoneWorkspace(
      String(req.params.projectId),
    );
    sendSuccess(res, data, 'Capstone workspace initialized', 201);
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
    const data = await capstoneService.getCapstoneWorkspace(
      String(req.params.projectId),
    );
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function upsertPhase(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const phase = await capstoneService.upsertCapstonePhase(
      String(req.params.capstoneId),
      req.body,
    );
    sendSuccess(res, phase, 'Phase saved', 201);
  } catch (err) {
    next(err);
  }
}

export async function addFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const feedback = await capstoneService.addMentorFeedback(
      String(req.params.capstoneId),
      req.user!.id,
      req.user!.role,
      req.body,
    );
    sendSuccess(res, feedback, 'Feedback submitted', 201);
  } catch (err) {
    next(err);
  }
}

export async function approvePhase(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const phase = await capstoneService.approveOrRequestChangesPhase(
      String(req.params.phaseId),
      req.user!.id,
      req.user!.role,
      req.body.status,
      req.body.feedback,
    );
    sendSuccess(res, phase, 'Phase review recorded');
  } catch (err) {
    next(err);
  }
}

export async function addSubmission(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const submission = await capstoneService.addPhaseSubmission(
      String(req.params.phaseId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, submission, 'Submission added', 201);
  } catch (err) {
    next(err);
  }
}

export async function getSubmissions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const submissions = await capstoneService.getPhaseSubmissions(String(req.params.phaseId));
    sendSuccess(res, submissions);
  } catch (err) {
    next(err);
  }
}

export async function submissionReadiness(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await capstoneService.getCapstoneWorkspace(
      String(req.params.capstoneId),
    );
    sendSuccess(res, {
      ...data.submissionReadiness,
      items: data.checklist,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateChecklist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const checklist = await capstoneService.updateSubmissionChecklist(
      String(req.params.capstoneId),
      req.user!.id,
      req.body.items,
    );
    sendSuccess(res, checklist, 'Submission checklist updated');
  } catch (err) {
    next(err);
  }
}
