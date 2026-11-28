import type {
  BlockerSeverity,
  BlockerStatus,
  CapstonePhaseStatus,
  MilestoneStatus,
  ProjectMemberRole,
  ProjectMode,
  ProjectStatus,
  ProjectType,
  ProjectVisibility,
  RiskLevel,
  TaskPriority,
  TaskStatus,
  UserNotificationPreferences,
  UserRole,
} from '../../../shared/types/index.js';

export type {
  BlockerSeverity,
  BlockerStatus,
  CapstonePhaseStatus,
  MilestoneStatus,
  ProjectMemberRole,
  ProjectMode,
  ProjectStatus,
  ProjectType,
  ProjectVisibility,
  RiskLevel,
  TaskPriority,
  TaskStatus,
  UserNotificationPreferences,
  UserRole,
};

export interface CodingStats {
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
  lastSyncedAt?: string;
}

export interface Certification {
  title: string;
  issuer: string;
  issueDate?: string;
  credentialUrl?: string;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  bio?: string;
  speciality?: string;
  college?: string;
  university?: string;
  cgpa?: number;
  semester?: number;
  location?: string;
  designation?: string;
  domain?: string;
  experienceYears?: number;
  workingAt?: string;
  githubUrl?: string;
  leetcodeUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  skills: string[];
  preferredLanguages: string[];
  preferredRoles: string[];
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  certifications?: Certification[];
  codingStats?: CodingStats;
  isEmailVerified: boolean;
  isPublicProfile: boolean;
  notificationPreferences?: UserNotificationPreferences;
}

export interface Project {
  _id: string;
  name: string;
  key: string;
  description: string;
  type: ProjectType;
  category: string;
  mode: ProjectMode;
  techStack: string[];
  ownerId: User | string;
  startDate: string;
  deadline: string;
  visibility: ProjectVisibility;
  status: ProjectStatus;
  objectives: string[];
  autoTransitionOnPrMerge: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  _id: string;
  projectId: string | { _id: string; name: string; key: string; type: ProjectType };
  taskKey: string;
  title: string;
  description: string;
  assignees: User[];
  reporterId: User;
  priority: TaskPriority;
  status: TaskStatus;
  startDate?: string;
  dueDate?: string;
  estimatedHours: number;
  actualHours: number;
  labels: string[];
  milestoneId?: { _id: string; title: string; status: MilestoneStatus } | string;
  blockerReason?: string;
  githubIssueNumber?: number;
  githubBranch?: string;
  githubPrNumber?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  _id: string;
  projectId: string;
  title: string;
  description: string;
  dueDate?: string;
  status: MilestoneStatus;
  order: number;
  isDefault: boolean;
}

export interface Team {
  _id: string;
  name: string;
  description: string;
  leaderId: User;
  projectInterests: string[];
  preferredTechStack: string[];
  requiredRoles: string[];
  maxSize: number;
  visibility: 'public' | 'private';
  members: Array<{ userId: User; role: string; joinedAt: string }>;
}

export interface TeamInvitation {
  _id: string;
  teamId: {
    _id: string;
    name: string;
    description: string;
    preferredTechStack: string[];
    requiredRoles: string[];
  };
  inviterId: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  role: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  message?: string;
  createdAt: string;
}

export interface RiskFactor {
  id: string;
  category: string;
  title: string;
  severity: RiskLevel;
  explanation: string;
  affectedItems: Array<{ id: string; label: string }>;
  recommendation: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}
