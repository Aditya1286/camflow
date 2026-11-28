import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';
import type { ProjectMemberRole, UserRole } from '../types/shared.js';
import { ProjectMemberModel } from '../modules/projects/member.model.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
  };
  projectRole?: ProjectMemberRole;
}

export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or invalid authorization header'));
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient platform role permissions'));
      return;
    }
    next();
  };
}

export function requireProjectRole(...allowedRoles: ProjectMemberRole[]) {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        next(new UnauthorizedError());
        return;
      }

      if (req.user.role === 'admin') {
        req.projectRole = 'owner';
        next();
        return;
      }

      const projectId = req.params.projectId;
      if (!projectId) {
        next(new ForbiddenError('Project context required'));
        return;
      }

      const membership = await ProjectMemberModel.findOne({
        projectId,
        userId: req.user.id,
      }).lean();

      if (!membership) {
        next(new ForbiddenError('You are not a member of this project'));
        return;
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
        next(new ForbiddenError('Insufficient project permissions'));
        return;
      }

      req.projectRole = membership.role;
      next();
    } catch (err) {
      next(err);
    }
  };
}
