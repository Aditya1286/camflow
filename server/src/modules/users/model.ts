import mongoose, { Document, Schema } from 'mongoose';
import type { UserNotificationPreferences, UserRole } from '../../types/shared.js';

export interface ICodingStats {
  totalQuestions: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalCommits: number;
  activeDays: number;
  maxStreak: number;
  currentStreak: number;
  contestsAttended: number;
  rating: number;
  publicRepos?: number;
  githubFollowers?: number;
  topLanguages?: string[];
  badges: string[];
  lastSyncedAt?: Date;
}

export interface ICertification {
  title: string;
  issuer: string;
  issueDate?: string;
  credentialUrl?: string;
}

export interface IUser extends Document {
  name: string;
  username?: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  avatarUrl?: string;
  bio?: string;
  speciality?: string;
  college?: string;
  university?: string;
  cgpa?: number;
  semester?: number;
  location?: string;
  // Mentor-specific fields
  designation?: string;
  domain?: string;
  experienceYears?: number;
  workingAt?: string;
  // Student external coding links & certifications
  githubUrl?: string;
  leetcodeUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  skills: string[];
  preferredLanguages: string[];
  preferredRoles: string[];
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  certifications: ICertification[];
  codingStats: ICodingStats;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  googleId?: string;
  isPublicProfile: boolean;
  notificationPreferences: UserNotificationPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    username: { type: String, trim: true, lowercase: true, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    role: {
      type: String,
      enum: ['student', 'team_leader', 'mentor', 'admin'],
      default: 'student',
    },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, maxlength: 500, default: '' },
    speciality: { type: String, maxlength: 120, default: '' },
    college: { type: String, maxlength: 120, default: '' },
    university: { type: String, maxlength: 160, default: '' },
    cgpa: { type: Number, min: 0, max: 10 },
    semester: { type: Number, min: 1, max: 12 },
    location: { type: String, maxlength: 100, default: 'India' },
    designation: { type: String, maxlength: 120, default: '' },
    domain: { type: String, maxlength: 160, default: '' },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    workingAt: { type: String, maxlength: 160, default: '' },
    githubUrl: { type: String, maxlength: 250, default: '' },
    leetcodeUrl: { type: String, maxlength: 250, default: '' },
    linkedinUrl: { type: String, maxlength: 250, default: '' },
    portfolioUrl: { type: String, maxlength: 250, default: '' },
    skills: { type: [String], default: [] },
    preferredLanguages: { type: [String], default: [] },
    preferredRoles: { type: [String], default: [] },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    certifications: [
      {
        title: { type: String, required: true, maxlength: 140 },
        issuer: { type: String, required: true, maxlength: 120 },
        issueDate: { type: String, maxlength: 40 },
        credentialUrl: { type: String, maxlength: 300 },
      },
    ],
    codingStats: {
      totalQuestions: { type: Number, default: 0, min: 0 },
      easySolved: { type: Number, default: 0, min: 0 },
      mediumSolved: { type: Number, default: 0, min: 0 },
      hardSolved: { type: Number, default: 0, min: 0 },
      totalCommits: { type: Number, default: 0, min: 0 },
      activeDays: { type: Number, default: 0, min: 0 },
      maxStreak: { type: Number, default: 0, min: 0 },
      currentStreak: { type: Number, default: 0, min: 0 },
      contestsAttended: { type: Number, default: 0, min: 0 },
      rating: { type: Number, default: 0, min: 0 },
      publicRepos: { type: Number, default: 0, min: 0 },
      githubFollowers: { type: Number, default: 0, min: 0 },
      topLanguages: { type: [String], default: [] },
      badges: { type: [String], default: [] },
      lastSyncedAt: { type: Date },
    },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    googleId: { type: String, sparse: true },
    isPublicProfile: { type: Boolean, default: true },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      taskAssignments: { type: Boolean, default: true },
      projectInvitations: { type: Boolean, default: true },
      deadlines: { type: Boolean, default: true },
      blockers: { type: Boolean, default: true },
      githubActivity: { type: Boolean, default: true },
      mentorFeedback: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

userSchema.index({ skills: 1 });
userSchema.index({ preferredRoles: 1 });
userSchema.index({ role: 1 });

export const UserModel = mongoose.model<IUser>('User', userSchema);
