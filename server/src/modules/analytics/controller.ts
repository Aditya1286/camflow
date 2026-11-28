import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as analyticsService from './service.js';
import { generateProjectPdfReport } from './pdf.service.js';

export async function dashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await analyticsService.getDashboardAnalytics(req.user!.id);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function projectAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await analyticsService.getProjectAnalytics(String(req.params.projectId));
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function downloadReport(
  reportType: 'contributions' | 'progress' | 'submission',
) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const pdfBuffer = await generateProjectPdfReport(
        String(req.params.projectId),
        reportType,
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="campusflow-${reportType}-report.pdf"`,
      );
      res.send(pdfBuffer);
    } catch (err) {
      next(err);
    }
  };
}
