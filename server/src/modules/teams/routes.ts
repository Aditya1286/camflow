import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import { createTeamSchema, inviteToTeamSchema, updateTeamSchema } from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/discover', controller.discover);
router.get('/recommendations', controller.recommendations);
router.get('/invitations/me', controller.myInvitations);
router.post('/invitations/:invitationId/respond', controller.respondInvitation);

router.post('/', validate({ body: createTeamSchema }), controller.create);
router.get('/', controller.list);
router.get('/:teamId', controller.getById);
router.patch('/:teamId', validate({ body: updateTeamSchema }), controller.update);
router.patch('/:teamId/lead', controller.assignLead);
router.delete('/:teamId', controller.remove);
router.post('/:teamId/invite', validate({ body: inviteToTeamSchema }), controller.invite);
router.post('/:teamId/join', controller.join);
router.get('/:teamId/members', controller.members);
router.delete('/:teamId/members/:userId', controller.removeMember);

export default router;
