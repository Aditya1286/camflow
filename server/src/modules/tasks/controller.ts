import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { parsePagination, sendPaginated, sendSuccess } from '../../utils/response.js';
import { BadRequestError } from '../../utils/errors.js';
import * as tasksService from './service.js';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await tasksService.createTask(
      String(req.params.projectId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, task, 'Task created', 201);
  } catch (err) {
    next(err);
  }
}

export async function listByProject(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const { items, total } = await tasksService.listProjectTasks(
      String(req.params.projectId),
      {
        status: req.query.status ? String(req.query.status) : undefined,
        priority: req.query.priority ? String(req.query.priority) : undefined,
        assignee: req.query.assignee ? String(req.query.assignee) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        overdue: req.query.overdue === 'true',
        page,
        limit,
      },
    );
    sendPaginated(res, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
}

export async function myTasks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tasks = await tasksService.listMyTasks(req.user!.id, {
      projectId: req.query.projectId ? String(req.query.projectId) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
    });
    sendSuccess(res, tasks);
  } catch (err) {
    next(err);
  }
}

export async function mentorTasks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tasks = await tasksService.listMentorTasks(req.user!.id);
    sendSuccess(res, tasks);
  } catch (err) {
    next(err);
  }
}

export async function mentorTaskComments(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const comments = await tasksService.listMentorTaskComments(String(req.params.taskId));
    sendSuccess(res, comments);
  } catch (err) {
    next(err);
  }
}

export async function getById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await tasksService.getTaskDetail(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
    );
    sendSuccess(res, task);
  } catch (err) {
    next(err);
  }
}

export async function update(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await tasksService.updateTask(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body,
    );
    sendSuccess(res, updated, 'Task updated');
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await tasksService.updateTaskStatus(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body.status,
      req.body.order,
      req.body.blockerReason,
    );
    sendSuccess(res, updated, 'Task status updated');
  } catch (err) {
    next(err);
  }
}

export async function assign(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updated = await tasksService.assignTask(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body.assignees,
    );
    sendSuccess(res, updated, 'Assignees updated');
  } catch (err) {
    next(err);
  }
}

export async function addComment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const comment = await tasksService.addComment(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body.content,
      req.body.mentions,
    );
    sendSuccess(res, comment, 'Comment added', 201);
  } catch (err) {
    next(err);
  }
}

export async function addDependency(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const dep = await tasksService.addDependency(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body.dependsOnTaskId,
      req.body.type,
    );
    sendSuccess(res, dep, 'Dependency added', 201);
  } catch (err) {
    next(err);
  }
}

export async function addSubtask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sub = await tasksService.addSubtask(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.body.title,
      req.body.assigneeId,
    );
    sendSuccess(res, sub, 'Subtask added', 201);
  } catch (err) {
    next(err);
  }
}

export async function toggleSubtask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sub = await tasksService.toggleSubtask(
      String(req.params.taskId),
      String(req.params.subtaskId),
      req.user!.id,
      req.user!.role,
    );
    sendSuccess(res, sub);
  } catch (err) {
    next(err);
  }
}

export async function addAttachment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) throw new BadRequestError('Attachment file required');
    const attachment = await tasksService.addAttachment(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
      req.file,
    );
    sendSuccess(res, attachment, 'Attachment uploaded', 201);
  } catch (err) {
    next(err);
  }
}

export async function remove(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await tasksService.deleteTask(
      String(req.params.taskId),
      req.user!.id,
      req.user!.role,
    );
    sendSuccess(res, result, 'Task deleted');
  } catch (err) {
    next(err);
  }
}
