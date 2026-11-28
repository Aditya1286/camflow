import { z } from 'zod';

const taskStatusEnum = z.enum([
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'done',
]);
const taskPriorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

export const createTaskSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(5000).optional().default(''),
  assignees: z.array(z.string()).optional().default([]),
  priority: taskPriorityEnum.optional().default('medium'),
  status: taskStatusEnum.optional().default('todo'),
  startDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().optional(),
  estimatedHours: z.number().min(0).max(500).optional().default(2),
  labels: z.array(z.string().max(40)).optional().default([]),
  milestoneId: z.string().optional(),
  githubIssueNumber: z.number().int().positive().optional(),
  githubBranch: z.string().max(120).optional(),
  githubPrNumber: z.number().int().positive().optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  actualHours: z.number().min(0).max(500).optional(),
  blockerReason: z.string().max(500).optional(),
  order: z.number().int().min(0).optional(),
});

export const updateTaskStatusSchema = z.object({
  status: taskStatusEnum,
  order: z.number().int().min(0).optional(),
  blockerReason: z.string().max(500).optional(),
});

export const assignTaskSchema = z.object({
  assignees: z.array(z.string()),
});

export const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
  mentions: z.array(z.string()).optional().default([]),
});

export const createDependencySchema = z.object({
  dependsOnTaskId: z.string().min(1),
  type: z.enum(['blocks', 'blocked_by']).optional().default('blocked_by'),
});

export const createSubtaskSchema = z.object({
  title: z.string().min(1).max(200),
  assigneeId: z.string().optional(),
});
