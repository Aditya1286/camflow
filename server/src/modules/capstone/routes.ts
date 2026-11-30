import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  approvePhaseSchema,
  mentorFeedbackSchema,
  phaseSubmissionSchema,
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
// Phase submissions: student/team-lead can POST text note; GET lists all submissions for phase
capstonePhasesRouter.post(
  '/:phaseId/submissions',
  validate({ body: phaseSubmissionSchema }),
  controller.addSubmission,
);
capstonePhasesRouter.get('/:phaseId/submissions', controller.getSubmissions);

