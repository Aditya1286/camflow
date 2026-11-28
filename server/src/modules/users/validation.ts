import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  username: z.string().min(2).max(40).optional(),
  bio: z.string().max(500).optional(),
  speciality: z.string().max(120).optional(),
  college: z.string().max(120).optional(),
  university: z.string().max(160).optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  location: z.string().max(100).optional(),
  designation: z.string().max(120).optional(),
  domain: z.string().max(160).optional(),
  experienceYears: z.coerce.number().min(0).max(60).optional(),
  workingAt: z.string().max(160).optional(),
  githubUrl: z.string().max(250).optional(),
  leetcodeUrl: z.string().max(250).optional(),
  linkedinUrl: z.string().max(250).optional(),
  portfolioUrl: z.string().max(250).optional(),
  preferredRoles: z.array(z.string().max(50)).optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  isPublicProfile: z.boolean().optional(),
  certifications: z
    .array(
      z.object({
        title: z.string().min(1).max(140),
        issuer: z.string().min(1).max(120),
        issueDate: z.string().max(40).optional().default(''),
        credentialUrl: z.string().max(300).optional().default(''),
      }),
    )
    .optional(),
  notificationPreferences: z
    .object({
      email: z.boolean().optional(),
      inApp: z.boolean().optional(),
      taskAssignments: z.boolean().optional(),
      projectInvitations: z.boolean().optional(),
      deadlines: z.boolean().optional(),
      blockers: z.boolean().optional(),
      githubActivity: z.boolean().optional(),
      mentorFeedback: z.boolean().optional(),
    })
    .optional(),
});

export const updateSkillsSchema = z.object({
  skills: z.array(z.string().min(1).max(50)).max(30),
  preferredLanguages: z.array(z.string().min(1).max(40)).max(15).optional(),
});
