import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as riskService from './service.js';

export async function getRisks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const analysis = await riskService.analyzeProjectRisks(String(req.params.projectId));
    sendSuccess(res, analysis);
  } catch (err) {
    next(err);
  }
}

export async function getHealth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const analysis = await riskService.analyzeProjectRisks(String(req.params.projectId));
    sendSuccess(res, {
      projectId: analysis.projectId,
      healthScore: analysis.healthScore,
      overallRisk: analysis.overallRisk,
      analyzedAt: analysis.analyzedAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRecommendations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const analysis = await riskService.analyzeProjectRisks(String(req.params.projectId));
    sendSuccess(
      res,
      analysis.factors.map((f) => ({
        category: f.category,
        severity: f.severity,
        recommendation: f.recommendation,
      })),
    );
  } catch (err) {
    next(err);
  }
}

export async function getWorkload(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const analysis = await riskService.analyzeProjectRisks(String(req.params.projectId));
    sendSuccess(res, analysis.workload);
  } catch (err) {
    next(err);
  }
}
