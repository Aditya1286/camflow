import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import * as controller from './controller.js';

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);
analyticsRouter.get('/dashboard', controller.dashboard);

export const projectAnalyticsRouter = Router({ mergeParams: true });
projectAnalyticsRouter.use(authenticate, requireProjectRole());
projectAnalyticsRouter.get('/analytics', controller.projectAnalytics);
projectAnalyticsRouter.get(
  '/reports/contributions',
  await controller.downloadReport('contributions'),
);
projectAnalyticsRouter.get(
  '/reports/progress',
  await controller.downloadReport('progress'),
);
projectAnalyticsRouter.get(
  '/reports/submission',
  await controller.downloadReport('submission'),
);
