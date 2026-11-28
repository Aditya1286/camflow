import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { parsePagination, sendPaginated, sendSuccess } from '../../utils/response.js';
import * as projectsService from './service.js';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const project = await projectsService.createProject(req.user!.id, req.body);
    sendSuccess(res, project, 'Project created', 201);
  } catch (err) {
    next(err);
  }
}

export async function list(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const { items, total } = await projectsService.listUserProjects(req.user!.id, {
      type: req.query.type ? String(req.query.type) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      page,
      limit,
    });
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

export async function getById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const project = await projectsService.getProjectById(String(req.params.projectId));
    sendSuccess(res, project);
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
    const updated = await projectsService.updateProject(
      String(req.params.projectId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, updated, 'Project updated');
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
    const result = await projectsService.deleteProject(
      String(req.params.projectId),
      req.user!.id,
    );
    sendSuccess(res, result, 'Project deleted');
  } catch (err) {
    next(err);
  }
}

export async function addMember(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const member = await projectsService.addOrUpdateProjectMember(
      String(req.params.projectId),
      req.user!.id,
      req.body.userId,
      req.body.role,
    );
    sendSuccess(res, member, 'Member added/updated');
  } catch (err) {
    next(err);
  }
}

export async function overview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await projectsService.getProjectOverview(String(req.params.projectId));
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function activity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const { items, total } = await projectsService.getProjectActivity(
      String(req.params.projectId),
      page,
      limit,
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
