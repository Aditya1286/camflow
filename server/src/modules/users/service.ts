import { UserModel } from './model.js';
import { sanitizeUser } from '../auth/service.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { uploadBufferToCloudinary } from '../../config/cloudinary.js';
import { ActivityLogModel } from '../analytics/activityLog.model.js';
import { ContributionRecordModel } from '../github/contributionRecord.model.js';

export async function getUserProfile(userId: string, requesterId: string) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  if (!user.isPublicProfile && user._id.toString() !== requesterId) {
    throw new ForbiddenError('This user profile is private');
  }
  return sanitizeUser(user);
}

export async function updateMyProfile(userId: string, updates: Record<string, unknown>) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  const allowedFields = [
    'name',
    'username',
    'bio',
    'speciality',
    'college',
    'university',
    'cgpa',
    'semester',
    'location',
    'designation',
    'domain',
    'experienceYears',
    'workingAt',
    'githubUrl',
    'leetcodeUrl',
    'linkedinUrl',
    'portfolioUrl',
    'preferredRoles',
    'experienceLevel',
    'certifications',
    'isPublicProfile',
  ] as const;

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      (user as unknown as Record<string, unknown>)[field] = updates[field];
    }
  }

  if (updates.codingStats && typeof updates.codingStats === 'object') {
    user.codingStats = {
      ...user.codingStats,
      ...(updates.codingStats as Record<string, unknown>),
    };
  }

  if (updates.notificationPreferences && typeof updates.notificationPreferences === 'object') {
    user.notificationPreferences = {
      ...user.notificationPreferences,
      ...(updates.notificationPreferences as Record<string, boolean>),
    };
  }

  await user.save();
  return sanitizeUser(user);
}

export async function updateMyAvatar(userId: string, file: Express.Multer.File) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  const uploaded = await uploadBufferToCloudinary(
    file.buffer,
    'avatars',
    `user-${userId}-${Date.now()}`,
  );
  user.avatarUrl = uploaded.url;
  await user.save();
  return sanitizeUser(user);
}

export async function updateMySkills(
  userId: string,
  skills: string[],
  preferredLanguages?: string[],
) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  user.skills = skills;
  if (preferredLanguages) {
    user.preferredLanguages = preferredLanguages;
  }
  await user.save();
  return sanitizeUser(user);
}

export async function getUserActivity(userId: string, page: number, limit: number) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ActivityLogModel.find({ actorId: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('projectId', 'name key')
      .lean(),
    ActivityLogModel.countDocuments({ actorId: userId }),
  ]);
  return { items, total };
}

export async function getUserContributions(userId: string) {
  const records = await ContributionRecordModel.find({ userId })
    .populate('projectId', 'name key type')
    .lean();

  const summary = records.reduce(
    (acc, r) => ({
      commitsCount: acc.commitsCount + r.commitsCount,
      prsCreated: acc.prsCreated + r.prsCreated,
      prsMerged: acc.prsMerged + r.prsMerged,
      reviewsCount: acc.reviewsCount + r.reviewsCount,
      issuesResolved: acc.issuesResolved + r.issuesResolved,
      additions: acc.additions + r.additions,
      deletions: acc.deletions + r.deletions,
      filesChanged: acc.filesChanged + r.filesChanged,
    }),
    {
      commitsCount: 0,
      prsCreated: 0,
      prsMerged: 0,
      reviewsCount: 0,
      issuesResolved: 0,
      additions: 0,
      deletions: 0,
      filesChanged: 0,
    },
  );

  return { summary, byProject: records };
}
