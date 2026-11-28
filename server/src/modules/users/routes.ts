import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { upload } from '../../middlewares/upload.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import { updateProfileSchema, updateSkillsSchema } from './validation.js';

const router = Router();

router.use(authenticate);

router.get('/me', controller.getMe);
router.patch('/me', validate({ body: updateProfileSchema }), controller.updateMe);
router.post('/me/avatar', upload.single('avatar'), controller.uploadAvatar);
router.post('/me/sync-profiles', controller.syncProfiles);
router.patch('/me/skills', validate({ body: updateSkillsSchema }), controller.updateSkills);

router.get('/:userId', controller.getById);
router.get('/:userId/activity', controller.getActivity);
router.get('/:userId/contributions', controller.getContributions);

export default router;
