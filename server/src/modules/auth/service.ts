import bcrypt from 'bcrypt';
import { UserModel, IUser } from '../users/model.js';
import { RefreshSessionModel } from './model.js';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
} from '../../utils/errors.js';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt.js';
import { sendMail } from '../../config/mailer.js';
import { env } from '../../config/env.js';
import type { UserRole } from '../../types/shared.js';

const SALT_ROUNDS = 12;

export function sanitizeUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username ?? user.email.split('@')[0],
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl ?? '',
    bio: user.bio ?? '',
    speciality: user.speciality ?? '',
    college: user.college ?? '',
    university: user.university ?? user.college ?? '',
    cgpa: user.cgpa,
    semester: user.semester,
    location: user.location ?? 'India',
    designation: user.designation ?? '',
    domain: user.domain ?? '',
    experienceYears: user.experienceYears ?? 0,
    workingAt: user.workingAt ?? user.university ?? '',
    githubUrl: user.githubUrl ?? '',
    leetcodeUrl: user.leetcodeUrl ?? '',
    linkedinUrl: user.linkedinUrl ?? '',
    portfolioUrl: user.portfolioUrl ?? '',
    skills: user.skills,
    preferredLanguages: user.preferredLanguages,
    preferredRoles: user.preferredRoles,
    experienceLevel: user.experienceLevel,
    certifications: user.certifications ?? [],
    codingStats: user.codingStats ?? {
      totalQuestions: 0,
      easySolved: 0,
      mediumSolved: 0,
      hardSolved: 0,
      totalCommits: 0,
      activeDays: 0,
      maxStreak: 0,
      currentStreak: 0,
      contestsAttended: 0,
      rating: 0,
      publicRepos: 0,
      githubFollowers: 0,
      topLanguages: [],
      badges: [],
    },
    isEmailVerified: user.isEmailVerified,
    isPublicProfile: user.isPublicProfile,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };
}

async function issueSessionTokens(
  user: IUser,
  meta: { userAgent?: string; ipAddress?: string },
) {
  const rawRefresh = generateRandomToken(40);
  const tokenHash = hashToken(rawRefresh);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const session = await RefreshSessionModel.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  const refreshToken = signRefreshToken({
    sub: user._id.toString(),
    sessionId: session._id.toString(),
  });

  return { accessToken, refreshToken, rawRefresh };
}

export async function registerUser(
  input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    college?: string;
  },
  meta: { userAgent?: string; ipAddress?: string },
) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const verificationToken = generateRandomToken(24);

  const user = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role,
    college: input.college ?? '',
    emailVerificationToken: hashToken(verificationToken),
    isEmailVerified: false,
  });

  await sendMail({
    to: user.email,
    subject: 'Verify your CampusFlow account',
    html: `<p>Welcome to CampusFlow, ${user.name}!</p><p>Verify your email: <a href="${env.CLIENT_URL}/verify-email?token=${verificationToken}">Click here</a></p>`,
  }).catch(() => undefined);

  const tokens = await issueSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function loginUser(
  input: { email: string; password: string; role?: UserRole },
  meta: { userAgent?: string; ipAddress?: string },
) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() }).select(
    '+passwordHash',
  );
  if (!user || !user.passwordHash) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (input.role && user.role !== input.role && user.role !== 'admin') {
    throw new UnauthorizedError(
      `This account is registered as "${user.role.replace('_', ' ')}", not "${input.role.replace('_', ' ')}".`,
    );
  }

  const tokens = await issueSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function googleLoginUser(
  input: { email: string; name: string; googleId: string; avatarUrl?: string },
  meta: { userAgent?: string; ipAddress?: string },
) {
  let user = await UserModel.findOne({
    $or: [{ googleId: input.googleId }, { email: input.email.toLowerCase() }],
  });

  if (!user) {
    user = await UserModel.create({
      name: input.name,
      email: input.email.toLowerCase(),
      googleId: input.googleId,
      avatarUrl: input.avatarUrl ?? '',
      isEmailVerified: true,
      role: 'student',
    });
  } else if (!user.googleId) {
    user.googleId = input.googleId;
    user.isEmailVerified = true;
    await user.save();
  }

  const tokens = await issueSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function rotateRefreshToken(
  refreshJwt: string | undefined,
  meta: { userAgent?: string; ipAddress?: string },
) {
  if (!refreshJwt) {
    throw new UnauthorizedError('Refresh token missing');
  }

  let payload: { sub: string; sessionId: string };
  try {
    payload = verifyRefreshToken(refreshJwt);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  const session = await RefreshSessionModel.findById(payload.sessionId);
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh session revoked or expired');
  }

  session.revokedAt = new Date();
  await session.save();

  const user = await UserModel.findById(payload.sub);
  if (!user) {
    throw new UnauthorizedError('User no longer exists');
  }

  const tokens = await issueSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function logoutSession(refreshJwt: string | undefined) {
  if (!refreshJwt) return;
  try {
    const payload = verifyRefreshToken(refreshJwt);
    await RefreshSessionModel.findByIdAndUpdate(payload.sessionId, {
      revokedAt: new Date(),
    });
  } catch {
    // Ignore invalid token on logout
  }
}

export async function verifyEmailToken(rawToken: string) {
  if (!rawToken) throw new BadRequestError('Verification token required');
  const hashed = hashToken(rawToken);
  const user = await UserModel.findOne({ emailVerificationToken: hashed }).select(
    '+emailVerificationToken',
  );
  if (!user) {
    throw new BadRequestError('Invalid or expired verification token');
  }
  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();
  return { verified: true };
}

export async function requestPasswordReset(email: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { sent: true }; // Prevent email enumeration
  }

  const rawToken = generateRandomToken(24);
  user.resetPasswordToken = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  await sendMail({
    to: user.email,
    subject: 'Reset your CampusFlow password',
    html: `<p>Reset your password: <a href="${env.CLIENT_URL}/reset-password?token=${rawToken}">Reset Password</a></p>`,
  }).catch(() => undefined);

  return { sent: true };
}

export async function resetPassword(rawToken: string, newPassword: string) {
  const hashed = hashToken(rawToken);
  const user = await UserModel.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new BadRequestError('Invalid or expired reset token');
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await RefreshSessionModel.updateMany(
    { userId: user._id, revokedAt: { $exists: false } },
    { revokedAt: new Date() },
  );

  return { reset: true };
}

export async function getCurrentUser(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');
  return sanitizeUser(user);
}
