import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { upload } from '../../middlewares/upload.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import {
  assignTaskSchema,
  createCommentSchema,
  createDependencySchema,
  createSubtaskSchema,
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from './validation.js';

export const projectTasksRouter = Router({ mergeParams: true });
projectTasksRouter.use(authenticate, requireProjectRole());

projectTasksRouter.post('/', validate({ body: createTaskSchema }), controller.create);
projectTasksRouter.get('/', controller.listByProject);

export const tasksRouter = Router();
tasksRouter.use(authenticate);

tasksRouter.get('/my', controller.myTasks);
tasksRouter.get('/mentor-board', controller.mentorTasks);
tasksRouter.get('/:taskId/mentor-comments', controller.mentorTaskComments);
tasksRouter.get('/:taskId', controller.getById);
tasksRouter.patch('/:taskId', validate({ body: updateTaskSchema }), controller.update);
tasksRouter.delete('/:taskId', controller.remove);
tasksRouter.patch(
  '/:taskId/status',
  validate({ body: updateTaskStatusSchema }),
  controller.updateStatus,
);
tasksRouter.post('/:taskId/assign', validate({ body: assignTaskSchema }), controller.assign);
tasksRouter.post(
  '/:taskId/comments',
  validate({ body: createCommentSchema }),
  controller.addComment,
);
tasksRouter.post(
  '/:taskId/dependencies',
  validate({ body: createDependencySchema }),
  controller.addDependency,
);
tasksRouter.post(
  '/:taskId/subtasks',
  validate({ body: createSubtaskSchema }),
  controller.addSubtask,
);
tasksRouter.patch('/:taskId/subtasks/:subtaskId/toggle', controller.toggleSubtask);
tasksRouter.post('/:taskId/attachments', upload.single('file'), controller.addAttachment);
