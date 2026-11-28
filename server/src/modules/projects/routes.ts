import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  addProjectMemberSchema,
  createProjectSchema,
  updateProjectSchema,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.post('/', validate({ body: createProjectSchema }), controller.create);
router.get('/', controller.list);

router.get('/:projectId', requireProjectRole(), controller.getById);
router.patch(
  '/:projectId',
  requireProjectRole('owner', 'leader'),
  validate({ body: updateProjectSchema }),
  controller.update,
);
router.delete('/:projectId', requireProjectRole('owner'), controller.remove);
router.post(
  '/:projectId/members',
  requireProjectRole('owner', 'leader'),
  validate({ body: addProjectMemberSchema }),
  controller.addMember,
);
router.get('/:projectId/overview', requireProjectRole(), controller.overview);
router.get('/:projectId/activity', requireProjectRole(), controller.activity);

export default router;
