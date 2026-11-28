import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import * as controller from './controller.js';

export const projectRiskRouter = Router({ mergeParams: true });
projectRiskRouter.use(authenticate, requireProjectRole());

projectRiskRouter.get('/risks', controller.getRisks);
projectRiskRouter.get('/health', controller.getHealth);
projectRiskRouter.get('/recommendations', controller.getRecommendations);
projectRiskRouter.get('/workload', controller.getWorkload);
