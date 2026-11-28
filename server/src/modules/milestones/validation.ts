import { z } from 'zod';

export const createMilestoneSchema = z.object({
  title: z.string().min(2).max(150),
  description: z.string().max(1000).optional().default(''),
  dueDate: z.coerce.date().optional(),
  order: z.number().int().min(0).optional(),
});

export const updateMilestoneSchema = createMilestoneSchema.partial();

export const updateMilestoneStatusSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed', 'delayed']),
});
