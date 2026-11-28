import { ProjectModel } from './model.js';
import { ProjectMemberModel } from './member.model.js';
import { TaskModel } from '../tasks/model.js';
import { MilestoneModel } from '../milestones/model.js';
import {
  DEFAULT_DEMO_READINESS,
  DEFAULT_HACKATHON_MILESTONES,
  HackathonModel,
} from '../hackathon/model.js';
import { CapstonePhaseModel, DEFAULT_CAPSTONE_PHASES } from '../capstone/model.js';
import {
  DEFAULT_SUBMISSION_ITEMS,
  SubmissionChecklistModel,
} from '../submissions/model.js';
import { ContributionRecordModel } from '../github/contributionRecord.model.js';
import { ActivityLogModel, logActivity } from '../analytics/activityLog.model.js';
import { createNotification } from '../notifications/service.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import type { ProjectMemberRole } from '../../types/shared.js';

function generateProjectKey(name: string): string {
  const letters = name.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const base = letters.slice(0, 4) || 'CF';
  return `${base}${Math.floor(10 + Math.random() * 89)}`;
}

export async function createProject(
  ownerId: string,
  input: {
    name: string;
    key?: string;
    description: string;
    type: 'hackathon' | 'capstone';
    category: string;
    mode: 'remote' | 'hybrid' | 'onsite';
    techStack: string[];
    startDate: Date;
    deadline: Date;
    visibility: 'public' | 'private' | 'team';
    objectives: string[];
    memberIds: string[];
    hackathonDurationHours?: 24 | 36 | 48;
  },
) {
  const key = (input.key ?? generateProjectKey(input.name)).toUpperCase();
  const existingKey = await ProjectModel.findOne({ key }).lean();
  if (existingKey) {
    throw new ConflictError(`Project key "${key}" is already in use`);
  }

  const project = await ProjectModel.create({
    name: input.name,
    key,
    description: input.description,
    type: input.type,
    category: input.category,
    mode: input.mode,
    techStack: input.techStack,
    ownerId,
    startDate: input.startDate,
    deadline: input.deadline,
    visibility: input.visibility,
    objectives: input.objectives,
  });

  await ProjectMemberModel.create({
    projectId: project._id,
    userId: ownerId,
    role: 'owner',
  });

  const uniqueMemberIds = Array.from(new Set(input.memberIds)).filter((id) => id !== ownerId);
  for (const memberId of uniqueMemberIds) {
    await ProjectMemberModel.create({
      projectId: project._id,
      userId: memberId,
      role: 'member',
    });
    await createNotification({
      userId: memberId,
      projectId: project._id.toString(),
      type: 'project_invitation',
      title: `Added to ${project.name}`,
      message: `You were added to the ${project.type} project "${project.name}".`,
      link: `/projects/${project._id}`,
    });
  }

  if (input.type === 'hackathon') {
    const duration = input.hackathonDurationHours ?? 36;
    const endTime = new Date(input.startDate.getTime() + duration * 60 * 60 * 1000);
    await HackathonModel.create({
      projectId: project._id,
      eventName: `${project.name} Hackathon`,
      durationHours: duration,
      startTime: input.startDate,
      endTime,
      submissionDeadline: input.deadline,
      demoReadinessChecklist: DEFAULT_DEMO_READINESS.map((item) => ({
        key: item.key,
        label: item.label,
        completed: false,
      })),
    });

    await MilestoneModel.insertMany(
      DEFAULT_HACKATHON_MILESTONES.map((title, idx) => ({
        projectId: project._id,
        title,
        order: idx + 1,
        isDefault: true,
        status: 'not_started',
      })),
    );
  } else {
    await CapstonePhaseModel.insertMany(
      DEFAULT_CAPSTONE_PHASES.map((p) => ({
        projectId: project._id,
        phaseNumber: p.phaseNumber,
        name: p.name,
        status: 'not_started',
      })),
    );
    await SubmissionChecklistModel.create({
      projectId: project._id,
      items: DEFAULT_SUBMISSION_ITEMS.map((item) => ({
        key: item.key,
        label: item.label,
        completed: false,
      })),
    });
  }

  await logActivity({
    projectId: project._id,
    actorId: ownerId,
    action: 'project.created',
    entityType: 'project',
    entityId: project._id.toString(),
    metadata: { name: project.name, type: project.type },
  });

  return project;
}

export async function listUserProjects(
  userId: string,
  filters: { type?: string; status?: string; page: number; limit: number },
) {
  const memberships = await ProjectMemberModel.find({ userId }).lean();
  const projectIds = memberships.map((m) => m.projectId);

  const query: Record<string, unknown> = { _id: { $in: projectIds } };
  if (filters.type) query.type = filters.type;
  if (filters.status) query.status = filters.status;

  const skip = (filters.page - 1) * filters.limit;
  const [projects, total] = await Promise.all([
    ProjectModel.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(filters.limit)
      .populate('ownerId', 'name email avatarUrl')
      .lean(),
    ProjectModel.countDocuments(query),
  ]);

  return { items: projects, total };
}

export async function getProjectById(projectId: string) {
  const project = await ProjectModel.findById(projectId)
    .populate('ownerId', 'name email avatarUrl')
    .lean();
  if (!project) throw new NotFoundError('Project not found');

  const members = await ProjectMemberModel.find({ projectId })
    .populate('userId', 'name email avatarUrl role skills preferredRoles')
    .lean();

  return { ...project, members };
}

export async function updateProject(
  projectId: string,
  actorId: string,
  updates: Record<string, unknown>,
) {
  const project = await ProjectModel.findByIdAndUpdate(projectId, updates, {
    new: true,
    runValidators: true,
  });
  if (!project) throw new NotFoundError('Project not found');

  await logActivity({
    projectId,
    actorId,
    action: 'project.updated',
    entityType: 'project',
    entityId: projectId,
  });
  return project;
}

export async function deleteProject(projectId: string, actorId: string) {
  const project = await ProjectModel.findById(projectId);
  if (!project) throw new NotFoundError('Project not found');
  if (project.ownerId.toString() !== actorId) {
    throw new ForbiddenError('Only the project owner can delete this project');
  }
  await ProjectModel.findByIdAndDelete(projectId);
  await ProjectMemberModel.deleteMany({ projectId });
  await TaskModel.deleteMany({ projectId });
  await MilestoneModel.deleteMany({ projectId });
  return { deleted: true };
}

export async function addOrUpdateProjectMember(
  projectId: string,
  actorId: string,
  targetUserId: string,
  role: ProjectMemberRole,
) {
  const project = await ProjectModel.findById(projectId);
  if (!project) throw new NotFoundError('Project not found');

  const member = await ProjectMemberModel.findOneAndUpdate(
    { projectId, userId: targetUserId },
    { role },
    { upsert: true, new: true },
  ).populate('userId', 'name email avatarUrl role');

  await createNotification({
    userId: targetUserId,
    projectId,
    type: 'project_invitation',
    title: `Role updated in ${project.name}`,
    message: `You have been assigned the "${role}" role in ${project.name}.`,
    link: `/projects/${projectId}`,
  });

  await logActivity({
    projectId,
    actorId,
    action: 'project.member_updated',
    entityType: 'project_member',
    entityId: targetUserId,
    metadata: { role },
  });

  return member;
}

export async function getProjectOverview(projectId: string) {
  const [project, tasks, milestones, members, contributions] = await Promise.all([
    ProjectModel.findById(projectId).lean(),
    TaskModel.find({ projectId }).lean(),
    MilestoneModel.find({ projectId }).sort({ order: 1 }).lean(),
    ProjectMemberModel.find({ projectId }).populate('userId', 'name email avatarUrl').lean(),
    ContributionRecordModel.find({ projectId }).lean(),
  ]);

  if (!project) throw new NotFoundError('Project not found');

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < now,
  ).length;
  const blockedTasks = tasks.filter((t) => t.status === 'blocked').length;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const completedMilestones = milestones.filter((m) => m.status === 'completed').length;

  const githubStats = contributions.reduce(
    (acc, c) => ({
      commits: acc.commits + c.commitsCount,
      prsMerged: acc.prsMerged + c.prsMerged,
      reviews: acc.reviews + c.reviewsCount,
      issuesResolved: acc.issuesResolved + c.issuesResolved,
    }),
    { commits: 0, prsMerged: 0, reviews: 0, issuesResolved: 0 },
  );

  let healthStatus: 'healthy' | 'at_risk' | 'critical' = 'healthy';
  if (overdueTasks > 3 || blockedTasks > 2) healthStatus = 'critical';
  else if (overdueTasks > 0 || blockedTasks > 0) healthStatus = 'at_risk';

  return {
    project,
    stats: {
      completionPercentage,
      totalTasks,
      completedTasks,
      overdueTasks,
      blockedTasks,
      activeMembers: members.length,
      totalMilestones: milestones.length,
      completedMilestones,
      healthStatus,
    },
    githubStats,
    upcomingMilestones: milestones.filter((m) => m.status !== 'completed').slice(0, 5),
    members,
  };
}

export async function getProjectActivity(projectId: string, page: number, limit: number) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ActivityLogModel.find({ projectId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actorId', 'name email avatarUrl')
      .lean(),
    ActivityLogModel.countDocuments({ projectId }),
  ]);
  return { items, total };
}
