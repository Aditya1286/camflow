import { z } from 'zod';

export const connectRepoSchema = z.object({
  projectId: z.string().min(1),
  owner: z.string().min(1),
  name: z.string().min(1),
});

export const linkTaskGitHubSchema = z.object({
  issueNumber: z.number().int().positive().optional(),
  prNumber: z.number().int().positive().optional(),
  branch: z.string().max(150).optional(),
  commitSha: z.string().max(64).optional(),
});
