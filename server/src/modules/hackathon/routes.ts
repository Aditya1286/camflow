import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  createBlockerSchema,
  createHackathonSchema,
  updateBlockerSchema,
  updateHackathonSchema,
} from './validation.js';

export const projectHackathonRouter = Router({ mergeParams: true });
projectHackathonRouter.use(authenticate, requireProjectRole());
projectHackathonRouter.post(
  '/',
  validate({ body: createHackathonSchema }),
  controller.init,
);
projectHackathonRouter.get('/', controller.getByProject);

export const hackathonsRouter = Router();
hackathonsRouter.use(authenticate);
hackathonsRouter.patch(
  '/:hackathonId',
  validate({ body: updateHackathonSchema }),
  controller.update,
);
hackathonsRouter.get('/:hackathonId/countdown', controller.countdown);
hackathonsRouter.get('/:hackathonId/readiness', controller.readiness);
hackathonsRouter.post(
  '/:hackathonId/blockers',
  validate({ body: createBlockerSchema }),
  controller.createBlocker,
);

export const blockersRouter = Router();
blockersRouter.use(authenticate);
blockersRouter.patch(
  '/:blockerId',
  validate({ body: updateBlockerSchema }),
  controller.updateBlocker,
);
