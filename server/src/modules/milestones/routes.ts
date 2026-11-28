import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  createMilestoneSchema,
  updateMilestoneSchema,
  updateMilestoneStatusSchema,
} from './validation.js';

export const projectMilestonesRouter = Router({ mergeParams: true });
projectMilestonesRouter.use(authenticate, requireProjectRole());

projectMilestonesRouter.post(
  '/',
  validate({ body: createMilestoneSchema }),
  controller.create,
);
projectMilestonesRouter.get('/', controller.list);

export const milestonesRouter = Router();
milestonesRouter.use(authenticate);

milestonesRouter.patch(
  '/:milestoneId',
  validate({ body: updateMilestoneSchema }),
  controller.update,
);
milestonesRouter.patch(
  '/:milestoneId/status',
  validate({ body: updateMilestoneStatusSchema }),
  controller.updateStatus,
);
milestonesRouter.delete('/:milestoneId', controller.remove);
