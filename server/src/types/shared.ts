export type UserRole = 'student' | 'team_leader' | 'mentor' | 'admin';

export type ProjectType = 'hackathon' | 'capstone';
export type ProjectMode = 'remote' | 'hybrid' | 'onsite';
export type ProjectVisibility = 'public' | 'private' | 'team';
export type ProjectStatus = 'planning' | 'active' | 'completed' | 'archived';
export type ProjectMemberRole = 'owner' | 'leader' | 'member' | 'mentor' | 'viewer';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'blocked' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type MilestoneStatus = 'not_started' | 'in_progress' | 'completed' | 'delayed';

export type BlockerSeverity = 'low' | 'medium' | 'high' | 'critical';
export type BlockerStatus = 'open' | 'investigating' | 'resolved';

export type CapstonePhaseStatus =
  | 'not_started'
  | 'in_progress'
  | 'pending_review'
  | 'changes_requested'
  | 'approved';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UserNotificationPreferences {
  email: boolean;
  inApp: boolean;
  taskAssignments: boolean;
  projectInvitations: boolean;
  deadlines: boolean;
  blockers: boolean;
  githubActivity: boolean;
  mentorFeedback: boolean;
}
