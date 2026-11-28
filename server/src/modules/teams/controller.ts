import { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { sendSuccess } from '../../utils/response.js';
import * as teamsService from './service.js';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const team = await teamsService.createTeam(req.user!.id, req.body);
    sendSuccess(res, team, 'Team created', 201);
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
    const teams = await teamsService.listTeams(req.user!.id);
    sendSuccess(res, teams);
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
    const team = await teamsService.getTeamById(String(req.params.teamId));
    sendSuccess(res, team);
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
    const updated = await teamsService.updateTeam(
      String(req.params.teamId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, updated, 'Team updated');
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
    const result = await teamsService.deleteTeam(
      String(req.params.teamId),
      req.user!.id,
    );
    sendSuccess(res, result, 'Team deleted');
  } catch (err) {
    next(err);
  }
}

export async function invite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const invitation = await teamsService.inviteMember(
      String(req.params.teamId),
      req.user!.id,
      req.body,
    );
    sendSuccess(res, invitation, 'Invitation sent', 201);
  } catch (err) {
    next(err);
  }
}

export async function join(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const team = await teamsService.joinTeam(
      String(req.params.teamId),
      req.user!.id,
      req.body?.role,
    );
    sendSuccess(res, team, 'Joined team');
  } catch (err) {
    next(err);
  }
}

export async function members(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const team = await teamsService.getTeamById(String(req.params.teamId));
    sendSuccess(res, team.members);
  } catch (err) {
    next(err);
  }
}

export async function myInvitations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const invitations = await teamsService.getMyInvitations(req.user!.id);
    sendSuccess(res, invitations);
  } catch (err) {
    next(err);
  }
}

export async function respondInvitation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const action = req.body.action === 'reject' ? 'reject' : 'accept';
    const result = await teamsService.respondToInvitation(
      String(req.params.invitationId),
      req.user!.id,
      action,
    );
    sendSuccess(res, result, `Invitation ${action}ed`);
  } catch (err) {
    next(err);
  }
}

export async function assignLead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const team = await teamsService.assignTeamLead(
      String(req.params.teamId),
      req.user!.id,
      req.user!.role,
      req.body.userId,
    );
    sendSuccess(res, team, 'Team Lead assigned');
  } catch (err) {
    next(err);
  }
}

export async function removeMember(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const team = await teamsService.removeTeamMember(
      String(req.params.teamId),
      req.user!.id,
      String(req.params.userId),
    );
    sendSuccess(res, team, 'Member removed');
  } catch (err) {
    next(err);
  }
}

export async function discover(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const users = await teamsService.discoverTeammates({
      skill: req.query.skill ? String(req.query.skill) : undefined,
      language: req.query.language ? String(req.query.language) : undefined,
      role: req.query.role ? String(req.query.role) : undefined,
      experience: req.query.experience ? String(req.query.experience) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
    });
    sendSuccess(res, users);
  } catch (err) {
    next(err);
  }
}

export async function recommendations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const teamId = String(req.query.teamId ?? '');
    if (!teamId) {
      sendSuccess(res, { recommendations: [], missingRoles: [], missingSkills: [] });
      return;
    }
    const result = await teamsService.getTeamRecommendations(teamId);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
