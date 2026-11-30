import { TeamModel } from './model.js';
import { TeamInvitationModel } from './invitation.model.js';
import { UserModel } from '../users/model.js';
import { createNotification } from '../notifications/service.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors.js';

export async function createTeam(
  creatorId: string,
  input: {
    name: string;
    description: string;
    projectInterests: string[];
    preferredTechStack: string[];
    requiredRoles: string[];
    maxSize: number;
    visibility: 'public' | 'private';
    designatedLeaderId?: string;
    mentorEmail?: string;
  },
) {
  // If a mentor/admin designates a specific team leader, use them as leaderId
  const leaderId = input.designatedLeaderId ?? creatorId;
  const creatorMembers: Array<{ userId: string; role: string; joinedAt: Date }> = [];

  // Always add creator as a member
  creatorMembers.push({ userId: creatorId, role: input.designatedLeaderId ? 'Mentor' : 'Team Leader', joinedAt: new Date() });

  // If a designated leader is different from creator, add them as Team Lead member
  if (input.designatedLeaderId && input.designatedLeaderId !== creatorId) {
    creatorMembers.push({ userId: input.designatedLeaderId, role: 'Team Leader', joinedAt: new Date() });
  }

  const team = await TeamModel.create({
    name: input.name,
    description: input.description,
    projectInterests: input.projectInterests,
    preferredTechStack: input.preferredTechStack,
    requiredRoles: input.requiredRoles,
    maxSize: input.maxSize,
    visibility: input.visibility,
    leaderId,
    members: creatorMembers,
  });

  // If designated leader is set, notify them
  if (input.designatedLeaderId && input.designatedLeaderId !== creatorId) {
    await createNotification({
      userId: input.designatedLeaderId,
      type: 'team_invitation',
      title: `Assigned as Team Lead: ${team.name}`,
      message: `You have been assigned as Team Lead for "${team.name}" by a mentor.`,
      link: `/teams`,
    });
  }

  // If mentorEmail is provided (team lead creating group), find and invite mentor
  if (input.mentorEmail) {
    const mentor = await UserModel.findOne({ email: input.mentorEmail, role: 'mentor' });
    if (mentor) {
      // Send invitation to mentor
      await TeamInvitationModel.create({
        teamId: team._id,
        inviterId: creatorId,
        inviteeId: mentor._id,
        role: 'Mentor',
        message: `You are invited to mentor the team "${team.name}". Please accept or decline the invitation.`,
      });
      await createNotification({
        userId: String(mentor._id),
        type: 'team_invitation',
        title: `Mentor Invitation: ${team.name}`,
        message: `You were invited to mentor the team "${team.name}". Visit Teams to accept or decline.`,
        link: `/teams`,
      });
    }
  }

  return team;
}

export async function listTeams(userId: string) {
  return TeamModel.find({
    $or: [{ visibility: 'public' }, { 'members.userId': userId }],
  })
    .populate('leaderId', 'name email avatarUrl')
    .populate('members.userId', 'name email avatarUrl skills preferredRoles')
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getTeamById(teamId: string) {
  const team = await TeamModel.findById(teamId)
    .populate('leaderId', 'name email avatarUrl')
    .populate('members.userId', 'name email avatarUrl skills preferredRoles experienceLevel')
    .lean();
  if (!team) throw new NotFoundError('Team not found');
  return team;
}

export async function updateTeam(
  teamId: string,
  actorId: string,
  updates: Record<string, unknown>,
) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');
  if (team.leaderId.toString() !== actorId) {
    throw new ForbiddenError('Only the team leader can update this team');
  }
  Object.assign(team, updates);
  await team.save();
  return team;
}

export async function deleteTeam(teamId: string, actorId: string) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');
  if (team.leaderId.toString() !== actorId) {
    throw new ForbiddenError('Only the team leader can delete this team');
  }
  await TeamModel.findByIdAndDelete(teamId);
  return { deleted: true };
}

export async function inviteMember(
  teamId: string,
  inviterId: string,
  input: { inviteeId: string; role: string; message?: string },
) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');

  if (team.members.some((m) => m.userId.toString() === input.inviteeId)) {
    throw new ConflictError('User is already a team member');
  }

  const invitation = await TeamInvitationModel.create({
    teamId,
    inviterId,
    inviteeId: input.inviteeId,
    role: input.role,
    message: input.message,
  });

  await createNotification({
    userId: input.inviteeId,
    type: 'team_invitation',
    title: `Team Invitation: ${team.name}`,
    message: `You were invited to join "${team.name}" as ${input.role}.`,
    link: `/teams`,
  });

  return invitation;
}

export async function joinTeam(teamId: string, userId: string, role = 'Developer') {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');

  if (team.members.some((m) => m.userId.toString() === userId)) {
    throw new ConflictError('Already a member of this team');
  }

  if (team.members.length >= team.maxSize) {
    throw new BadRequestError('Team has reached maximum capacity');
  }

  const pendingInvite = await TeamInvitationModel.findOne({
    teamId,
    inviteeId: userId,
    status: 'pending',
  });

  if (team.visibility === 'private' && !pendingInvite) {
    throw new ForbiddenError('Private team requires an invitation');
  }

  team.members.push({
    userId: userId as unknown as typeof team.leaderId,
    role: pendingInvite?.role ?? role,
    joinedAt: new Date(),
  });
  await team.save();

  if (pendingInvite) {
    pendingInvite.status = 'accepted';
    await pendingInvite.save();
  }

  return team;
}

export async function getMyInvitations(userId: string) {
  return TeamInvitationModel.find({ inviteeId: userId, status: 'pending' })
    .populate('teamId', 'name description preferredTechStack requiredRoles')
    .populate('inviterId', 'name email role avatarUrl')
    .sort({ createdAt: -1 })
    .lean();
}

export async function respondToInvitation(
  invitationId: string,
  userId: string,
  action: 'accept' | 'reject',
) {
  const invitation = await TeamInvitationModel.findOne({
    _id: invitationId,
    inviteeId: userId,
    status: 'pending',
  });
  if (!invitation) {
    throw new NotFoundError('Pending invitation not found');
  }

  const team = await TeamModel.findById(invitation.teamId);
  if (!team) {
    throw new NotFoundError('Team no longer exists');
  }

  if (action === 'reject') {
    invitation.status = 'rejected';
    await invitation.save();
    await createNotification({
      userId: invitation.inviterId.toString(),
      type: 'team_invitation',
      title: `Invitation declined for ${team.name}`,
      message: `A student declined the invitation to join "${team.name}".`,
      link: `/teams`,
    });
    return { status: 'rejected', invitation };
  }

  if (team.members.some((m) => m.userId.toString() === userId)) {
    invitation.status = 'accepted';
    await invitation.save();
    return { status: 'accepted', team };
  }

  if (team.members.length >= team.maxSize) {
    throw new BadRequestError('Team has reached maximum capacity');
  }

  team.members.push({
    userId: userId as unknown as typeof team.leaderId,
    role: invitation.role || 'Developer',
    joinedAt: new Date(),
  });
  await team.save();

  invitation.status = 'accepted';
  await invitation.save();

  await createNotification({
    userId: invitation.inviterId.toString(),
    type: 'team_invitation',
    title: `Invitation accepted for ${team.name}`,
    message: `A student accepted your invitation and joined "${team.name}".`,
    link: `/teams`,
  });

  return { status: 'accepted', team };
}

export async function assignTeamLead(
  teamId: string,
  actorId: string,
  actorRole: string,
  targetUserId: string,
) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');

  const isLeader = team.leaderId.toString() === actorId;
  const isMentorOrAdmin = actorRole === 'mentor' || actorRole === 'admin';
  if (!isLeader && !isMentorOrAdmin) {
    throw new ForbiddenError('Only a mentor, admin, or current team leader can assign Team Lead');
  }

  const member = team.members.find((m) => m.userId.toString() === targetUserId);
  if (!member) {
    // If mentor assigns a student not yet in members, add them automatically
    team.members.push({
      userId: targetUserId as unknown as typeof team.leaderId,
      role: 'Team Lead',
      joinedAt: new Date(),
    });
  } else {
    team.members.forEach((m) => {
      if (m.userId.toString() === targetUserId) {
        m.role = 'Team Lead';
      } else if (m.role === 'Team Lead' || m.role === 'Team Leader') {
        m.role = 'Developer';
      }
    });
  }

  team.leaderId = targetUserId as unknown as typeof team.leaderId;
  await team.save();

  await createNotification({
    userId: targetUserId,
    type: 'team_invitation',
    title: `Assigned as Team Lead: ${team.name}`,
    message: `You have been assigned as Team Lead for "${team.name}".`,
    link: `/teams`,
  });

  return getTeamById(teamId);
}

export async function removeTeamMember(
  teamId: string,
  actorId: string,
  targetUserId: string,
) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw new NotFoundError('Team not found');
  if (team.leaderId.toString() !== actorId && actorId !== targetUserId) {
    throw new ForbiddenError('Only the team leader can remove members');
  }
  if (team.leaderId.toString() === targetUserId) {
    throw new BadRequestError('Team leader cannot be removed');
  }

  team.members = team.members.filter((m) => m.userId.toString() !== targetUserId);
  await team.save();
  return team;
}

export async function discoverTeammates(filters: {
  skill?: string;
  language?: string;
  role?: string;
  experience?: string;
  search?: string;
}) {
  const query: Record<string, unknown> = { isPublicProfile: true };
  if (filters.skill) query.skills = { $in: [new RegExp(filters.skill, 'i')] };
  if (filters.language) {
    query.preferredLanguages = { $in: [new RegExp(filters.language, 'i')] };
  }
  if (filters.role) query.preferredRoles = { $in: [new RegExp(filters.role, 'i')] };
  if (filters.experience) query.experienceLevel = filters.experience;
  if (filters.search) {
    query.$or = [
      { name: new RegExp(filters.search, 'i') },
      { skills: new RegExp(filters.search, 'i') },
      { preferredRoles: new RegExp(filters.search, 'i') },
    ];
  }

  return UserModel.find(query)
    .select(
      'name username email avatarUrl bio speciality college university cgpa semester location githubUrl leetcodeUrl linkedinUrl skills preferredLanguages preferredRoles experienceLevel codingStats role',
    )
    .limit(50)
    .lean();
}

/**
 * Transparent rule-based skill-gap matching (no fake AI claims).
 * Computes missing roles/skills in the team and scores candidate users by overlap.
 */
export async function getTeamRecommendations(teamId: string) {
  const team = await TeamModel.findById(teamId)
    .populate('members.userId', 'skills preferredRoles')
    .lean();
  if (!team) throw new NotFoundError('Team not found');

  const existingMemberIds = new Set(
    team.members.map((m) =>
      typeof m.userId === 'object' && m.userId !== null && '_id' in m.userId
        ? String((m.userId as { _id: unknown })._id)
        : String(m.userId),
    ),
  );

  const filledRoles = new Set(team.members.map((m) => m.role.toLowerCase()));
  const missingRoles = team.requiredRoles.filter(
    (r) => !filledRoles.has(r.toLowerCase()),
  );

  const existingSkills = new Set<string>();
  for (const m of team.members) {
    const memberObj = m.userId as unknown as { skills?: string[] } | null;
    memberObj?.skills?.forEach((s) => existingSkills.add(s.toLowerCase()));
  }
  const missingSkills = team.preferredTechStack.filter(
    (s) => !existingSkills.has(s.toLowerCase()),
  );

  const candidates = await UserModel.find({
    isPublicProfile: true,
    _id: { $nin: Array.from(existingMemberIds) },
  })
    .select('name email avatarUrl skills preferredLanguages preferredRoles experienceLevel')
    .limit(100)
    .lean();

  const scored = candidates
    .map((candidate) => {
      const candidateSkills = new Set(candidate.skills.map((s) => s.toLowerCase()));
      const candidateRoles = new Set(candidate.preferredRoles.map((r) => r.toLowerCase()));

      const matchedMissingSkills = missingSkills.filter((s) =>
        candidateSkills.has(s.toLowerCase()),
      );
      const matchedStackSkills = team.preferredTechStack.filter((s) =>
        candidateSkills.has(s.toLowerCase()),
      );
      const matchedMissingRoles = missingRoles.filter((r) =>
        candidateRoles.has(r.toLowerCase()),
      );

      // Transparent deterministic score out of 100
      const roleScore =
        missingRoles.length > 0
          ? (matchedMissingRoles.length / missingRoles.length) * 50
          : 25;
      const skillGapScore =
        missingSkills.length > 0
          ? (matchedMissingSkills.length / missingSkills.length) * 35
          : 15;
      const stackScore =
        team.preferredTechStack.length > 0
          ? (matchedStackSkills.length / team.preferredTechStack.length) * 15
          : 10;

      const matchScore = Math.min(100, Math.round(roleScore + skillGapScore + stackScore));

      return {
        user: candidate,
        matchScore,
        breakdown: {
          matchedMissingRoles,
          matchedMissingSkills,
          matchedStackSkills,
        },
      };
    })
    .filter((c) => c.matchScore > 20)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 15);

  return {
    teamId: team._id,
    missingRoles,
    missingSkills,
    recommendations: scored,
  };
}
