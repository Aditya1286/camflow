import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  role: z.enum(['student', 'team_leader', 'mentor']).optional().default('student'),
  college: z.string().max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['student', 'team_leader', 'mentor', 'admin']).optional(),
});

export const googleLoginSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  googleId: z.string().min(1),
  avatarUrl: z.string().url().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(100),
});
