import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  approvePhaseSchema,
  mentorFeedbackSchema,
  updateSubmissionChecklistSchema,
  upsertPhaseSchema,
} from './validation.js';

export const projectCapstoneRouter = Router({ mergeParams: true });
projectCapstoneRouter.use(authenticate, requireProjectRole());
projectCapstoneRouter.post('/', controller.init);
projectCapstoneRouter.get('/', controller.getByProject);

export const capstonesRouter = Router();
capstonesRouter.use(authenticate);
capstonesRouter.post(
  '/:capstoneId/phases',
  validate({ body: upsertPhaseSchema }),
  controller.upsertPhase,
);
capstonesRouter.post(
  '/:capstoneId/feedback',
  validate({ body: mentorFeedbackSchema }),
  controller.addFeedback,
);
capstonesRouter.get('/:capstoneId/submission-readiness', controller.submissionReadiness);
capstonesRouter.patch(
  '/:capstoneId/submission-checklist',
  validate({ body: updateSubmissionChecklistSchema }),
  controller.updateChecklist,
);

export const capstonePhasesRouter = Router();
capstonePhasesRouter.use(authenticate);
capstonePhasesRouter.patch(
  '/:phaseId/approve',
  validate({ body: approvePhaseSchema }),
  controller.approvePhase,
);
