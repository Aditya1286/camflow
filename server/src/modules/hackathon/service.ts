import {
  DEFAULT_DEMO_READINESS,
  DEFAULT_HACKATHON_MILESTONES,
  HackathonModel,
} from './model.js';
import { BlockerModel } from './blocker.model.js';
import { MilestoneModel } from '../milestones/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { createNotification } from '../notifications/service.js';
import { emitToProject } from '../../sockets/index.js';
import { NotFoundError } from '../../utils/errors.js';

export async function initHackathonWorkspace(
  projectId: string,
  input: {
    eventName: string;
    durationHours: 24 | 36 | 48;
    startTime: Date;
    endTime: Date;
    submissionDeadline: Date;
  },
) {
  const existing = await HackathonModel.findOne({ projectId });
  if (existing) return existing;

  const hackathon = await HackathonModel.create({
    projectId,
    ...input,
    demoReadinessChecklist: DEFAULT_DEMO_READINESS.map((d) => ({
      key: d.key,
      label: d.label,
      completed: false,
    })),
  });

  const existingMilestones = await MilestoneModel.countDocuments({ projectId });
  if (existingMilestones === 0) {
    await MilestoneModel.insertMany(
      DEFAULT_HACKATHON_MILESTONES.map((title, idx) => ({
        projectId,
        title,
        order: idx + 1,
        isDefault: true,
        status: 'not_started',
      })),
    );
  }

  return hackathon;
}

export async function getHackathonWorkspace(projectId: string) {
  const hackathon = await HackathonModel.findOne({ projectId }).lean();
  if (!hackathon) throw new NotFoundError('Hackathon workspace not found');

  const [blockers, milestones] = await Promise.all([
    BlockerModel.find({ projectId })
      .populate('reportedBy', 'name email avatarUrl')
      .populate('assignedTo', 'name email avatarUrl')
      .populate('comments.authorId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .lean(),
    MilestoneModel.find({ projectId }).sort({ order: 1 }).lean(),
  ]);

  const countdown = computeServerCountdown(hackathon.submissionDeadline);
  const readiness = computeReadiness(hackathon.demoReadinessChecklist);

  return { hackathon, blockers, milestones, countdown, readiness };
}

export function computeServerCountdown(targetDate: Date) {
  const now = Date.now();
  const diffMs = Math.max(0, new Date(targetDate).getTime() - now);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    serverTimestamp: now,
    targetTimestamp: new Date(targetDate).getTime(),
    isExpired: diffMs === 0,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function computeReadiness(
  checklist: Array<{ key: string; label: string; completed: boolean }>,
) {
  const total = checklist.length;
  const completed = checklist.filter((i) => i.completed).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percentage, checklist };
}

export async function updateHackathon(
  hackathonId: string,
  userId: string,
  updates: Record<string, unknown>,
) {
  const hackathon = await HackathonModel.findById(hackathonId);
  if (!hackathon) throw new NotFoundError('Hackathon not found');

  if (Array.isArray(updates.demoReadinessChecklist)) {
    hackathon.demoReadinessChecklist = (
      updates.demoReadinessChecklist as Array<{
        key: string;
        label: string;
        completed: boolean;
      }>
    ).map((item) => ({
      ...item,
      updatedBy: userId as unknown as typeof hackathon.projectId,
    }));
  }

  const fields = [
    'eventName',
    'durationHours',
    'startTime',
    'endTime',
    'submissionDeadline',
    'finalReportSummary',
  ] as const;

  for (const field of fields) {
    if (updates[field] !== undefined) {
      (hackathon as unknown as Record<string, unknown>)[field] = updates[field];
    }
  }

  await hackathon.save();
  emitToProject(hackathon.projectId.toString(), 'hackathon:updated', hackathon);
  return hackathon;
}

export async function getCountdown(hackathonId: string) {
  const hackathon = await HackathonModel.findById(hackathonId).lean();
  if (!hackathon) throw new NotFoundError('Hackathon not found');
  return computeServerCountdown(hackathon.submissionDeadline);
}

export async function getReadiness(hackathonId: string) {
  const hackathon = await HackathonModel.findById(hackathonId).lean();
  if (!hackathon) throw new NotFoundError('Hackathon not found');
  return computeReadiness(hackathon.demoReadinessChecklist);
}

export async function raiseBlocker(
  hackathonId: string,
  reportedBy: string,
  input: {
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    assignedTo?: string;
  },
) {
  const hackathon = await HackathonModel.findById(hackathonId);
  if (!hackathon) throw new NotFoundError('Hackathon not found');

  const blocker = await BlockerModel.create({
    projectId: hackathon.projectId,
    hackathonId: hackathon._id,
    title: input.title,
    description: input.description,
    severity: input.severity,
    reportedBy,
    assignedTo: input.assignedTo,
  });

  if (input.severity === 'critical' || input.severity === 'high') {
    const members = await ProjectMemberModel.find({
      projectId: hackathon.projectId,
    }).lean();
    for (const member of members) {
      if (member.userId.toString() !== reportedBy) {
        await createNotification({
          userId: member.userId.toString(),
          projectId: hackathon.projectId.toString(),
          type: 'blocker_alert',
          title: `${input.severity.toUpperCase()} Blocker: ${input.title}`,
          message: input.description.slice(0, 160),
          link: `/projects/${hackathon.projectId}/hackathon`,
        });
      }
    }
  }

  emitToProject(hackathon.projectId.toString(), 'blocker:created', blocker);
  return blocker;
}

export async function updateBlocker(
  blockerId: string,
  actorId: string,
  updates: {
    status?: 'open' | 'investigating' | 'resolved';
    severity?: 'low' | 'medium' | 'high' | 'critical';
    assignedTo?: string;
    comment?: string;
  },
) {
  const blocker = await BlockerModel.findById(blockerId);
  if (!blocker) throw new NotFoundError('Blocker not found');

  if (updates.status) {
    blocker.status = updates.status;
    blocker.resolvedAt = updates.status === 'resolved' ? new Date() : undefined;
  }
  if (updates.severity) blocker.severity = updates.severity;
  if (updates.assignedTo) {
    blocker.assignedTo = updates.assignedTo as unknown as typeof blocker.reportedBy;
  }
  if (updates.comment) {
    blocker.comments.push({
      authorId: actorId as unknown as typeof blocker.reportedBy,
      text: updates.comment,
      createdAt: new Date(),
    });
  }

  await blocker.save();
  emitToProject(blocker.projectId.toString(), 'blocker:updated', blocker);
  return blocker;
}
