import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import * as controller from './controller.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.patch('/read-all', controller.markAllRead);
router.patch('/:notificationId/read', controller.markRead);
router.delete('/:notificationId', controller.remove);

export default router;
