import { z } from 'zod';

export const createHackathonSchema = z.object({
  eventName: z.string().min(2).max(150),
  durationHours: z.union([z.literal(24), z.literal(36), z.literal(48)]).default(36),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  submissionDeadline: z.coerce.date(),
});

export const updateHackathonSchema = z.object({
  eventName: z.string().min(2).max(150).optional(),
  durationHours: z.union([z.literal(24), z.literal(36), z.literal(48)]).optional(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  submissionDeadline: z.coerce.date().optional(),
  demoReadinessChecklist: z
    .array(
      z.object({
        key: z.string(),
        label: z.string(),
        completed: z.boolean(),
      }),
    )
    .optional(),
  finalReportSummary: z.string().max(4000).optional(),
});

export const createBlockerSchema = z.object({
  title: z.string().min(2).max(180),
  description: z.string().min(2).max(2000),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  assignedTo: z.string().optional(),
});

export const updateBlockerSchema = z.object({
  status: z.enum(['open', 'investigating', 'resolved']).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assignedTo: z.string().optional(),
  comment: z.string().max(1000).optional(),
});
