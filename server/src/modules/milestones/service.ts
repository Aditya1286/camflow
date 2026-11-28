import { MilestoneModel } from './model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { logActivity } from '../analytics/activityLog.model.js';
import { emitToProject } from '../../sockets/index.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import type { MilestoneStatus } from '../../types/shared.js';

async function assertMilestoneAccess(milestoneId: string, userId: string, userRole: string) {
  const milestone = await MilestoneModel.findById(milestoneId);
  if (!milestone) throw new NotFoundError('Milestone not found');
  if (userRole !== 'admin') {
    const member = await ProjectMemberModel.findOne({
      projectId: milestone.projectId,
      userId,
    }).lean();
    if (!member) throw new ForbiddenError('Not a member of this project');
  }
  return milestone;
}

export async function createMilestone(
  projectId: string,
  actorId: string,
  input: { title: string; description: string; dueDate?: Date; order?: number },
) {
  const count = await MilestoneModel.countDocuments({ projectId });
  const milestone = await MilestoneModel.create({
    ...input,
    projectId,
    order: input.order ?? count + 1,
  });
  await logActivity({
    projectId,
    actorId,
    action: 'milestone.created',
    entityType: 'milestone',
    entityId: milestone._id.toString(),
  });
  return milestone;
}

export async function listMilestones(projectId: string) {
  return MilestoneModel.find({ projectId }).sort({ order: 1, createdAt: 1 }).lean();
}

export async function updateMilestone(
  milestoneId: string,
  userId: string,
  userRole: string,
  updates: Record<string, unknown>,
) {
  const milestone = await assertMilestoneAccess(milestoneId, userId, userRole);
  Object.assign(milestone, updates);
  await milestone.save();
  return milestone;
}

export async function updateMilestoneStatus(
  milestoneId: string,
  userId: string,
  userRole: string,
  status: MilestoneStatus,
) {
  const milestone = await assertMilestoneAccess(milestoneId, userId, userRole);
  milestone.status = status;
  milestone.completedAt = status === 'completed' ? new Date() : undefined;
  await milestone.save();

  emitToProject(milestone.projectId.toString(), 'milestone:updated', milestone);
  return milestone;
}

export async function deleteMilestone(
  milestoneId: string,
  userId: string,
  userRole: string,
) {
  await assertMilestoneAccess(milestoneId, userId, userRole);
  await MilestoneModel.findByIdAndDelete(milestoneId);
  return { deleted: true };
}
