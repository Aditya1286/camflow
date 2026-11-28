import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(2).max(120),
  key: z
    .string()
    .min(2)
    .max(8)
    .regex(/^[A-Za-z0-9]+$/, 'Project key must be alphanumeric')
    .optional(),
  description: z.string().max(2000).optional().default(''),
  type: z.enum(['hackathon', 'capstone']),
  category: z.string().max(80).optional().default('Web Application'),
  mode: z.enum(['remote', 'hybrid', 'onsite']).optional().default('hybrid'),
  techStack: z.array(z.string().max(50)).optional().default([]),
  startDate: z.coerce.date(),
  deadline: z.coerce.date(),
  visibility: z.enum(['public', 'private', 'team']).optional().default('team'),
  objectives: z.array(z.string().max(300)).optional().default([]),
  memberIds: z.array(z.string()).optional().default([]),
  hackathonDurationHours: z.union([z.literal(24), z.literal(36), z.literal(48)]).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(2000).optional(),
  category: z.string().max(80).optional(),
  mode: z.enum(['remote', 'hybrid', 'onsite']).optional(),
  techStack: z.array(z.string().max(50)).optional(),
  startDate: z.coerce.date().optional(),
  deadline: z.coerce.date().optional(),
  visibility: z.enum(['public', 'private', 'team']).optional(),
  status: z.enum(['planning', 'active', 'completed', 'archived']).optional(),
  objectives: z.array(z.string().max(300)).optional(),
  autoTransitionOnPrMerge: z.boolean().optional(),
});

export const addProjectMemberSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(['leader', 'member', 'mentor', 'viewer']).optional().default('member'),
});
