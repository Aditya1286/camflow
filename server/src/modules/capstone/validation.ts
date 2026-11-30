import { z } from 'zod';

export const upsertPhaseSchema = z.object({
  phaseNumber: z.number().int().min(1).max(20).optional(),
  name: z.string().min(2).max(120),
  description: z.string().max(1500).optional().default(''),
  status: z
    .enum(['not_started', 'in_progress', 'pending_review', 'changes_requested', 'approved'])
    .optional(),
  dueDate: z.coerce.date().optional(),
  assignedMembers: z.array(z.string()).optional().default([]),
});

export const mentorFeedbackSchema = z.object({
  phaseId: z.string().optional(),
  feedback: z.string().min(2).max(2000),
  actionRequired: z
    .enum(['none', 'modifications_requested', 'approved'])
    .optional()
    .default('none'),
});

export const approvePhaseSchema = z.object({
  status: z.enum(['approved', 'changes_requested', 'in_progress', 'pending_review', 'not_started']),
  feedback: z.string().max(2000).optional(),
});

export const updateSubmissionChecklistSchema = z.object({
  items: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      completed: z.boolean(),
      artifactUrl: z.string().optional().default(''),
      notes: z.string().optional().default(''),
    }),
  ),
});

export const phaseSubmissionSchema = z.object({
  content: z.string().max(3000).optional().default(''),
  fileUrl: z.string().url().optional(),
  fileName: z.string().max(255).optional(),
  fileType: z.string().max(100).optional(),
});

