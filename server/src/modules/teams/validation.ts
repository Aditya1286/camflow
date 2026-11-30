import { z } from 'zod';

export const createTeamSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(1000).optional().default(''),
  projectInterests: z.array(z.string().max(60)).optional().default([]),
  preferredTechStack: z.array(z.string().max(50)).optional().default([]),
  requiredRoles: z.array(z.string().max(50)).optional().default([]),
  maxSize: z.number().int().min(2).max(12).optional().default(5),
  visibility: z.enum(['public', 'private']).optional().default('public'),
  // When mentor creates a group, they can designate a team leader
  designatedLeaderId: z.string().optional(),
  // When team lead creates group and wants to invite a mentor by email
  mentorEmail: z.string().email().optional(),
});

export const updateTeamSchema = createTeamSchema.partial();

export const inviteToTeamSchema = z.object({
  inviteeId: z.string().min(1),
  role: z.string().max(50).optional().default('Developer'),
  message: z.string().max(400).optional(),
});
