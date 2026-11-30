import { TaskModel } from './model.js';
import { SubtaskModel } from './subtask.model.js';
import { TaskCommentModel } from './comment.model.js';
import { TaskDependencyModel } from './dependency.model.js';
import { AttachmentModel } from './attachment.model.js';
import { ProjectModel } from '../projects/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { logActivity } from '../analytics/activityLog.model.js';
import { createNotification } from '../notifications/service.js';
import { emitToProject } from '../../sockets/index.js';
import { uploadBufferToCloudinary } from '../../config/cloudinary.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import type { TaskStatus } from '../../types/shared.js';

async function assertTaskProjectAccess(taskId: string, userId: string, userRole: string) {
  const task = await TaskModel.findById(taskId);
  if (!task) throw new NotFoundError('Task not found');

  if (userRole !== 'admin') {
    const member = await ProjectMemberModel.findOne({
      projectId: task.projectId,
      userId,
    }).lean();
    if (!member) throw new ForbiddenError('Not a member of this task project');
  }

  return task;
}

export async function createTask(
  projectId: string,
  reporterId: string,
  input: Record<string, unknown>,
) {
  const project = await ProjectModel.findByIdAndUpdate(
    projectId,
    { $inc: { taskSequence: 1 } },
    { new: true },
  );
  if (!project) throw new NotFoundError('Project not found');

  const taskKey = `${project.key}-${project.taskSequence}`;
  const task = await TaskModel.create({
    ...input,
    projectId,
    reporterId,
    taskKey,
  });

  const assignees = (input.assignees as string[] | undefined) ?? [];
  for (const assigneeId of assignees) {
    if (assigneeId !== reporterId) {
      await createNotification({
        userId: assigneeId,
        projectId,
        type: 'task_assigned',
        title: `New task assigned: ${task.taskKey}`,
        message: `You were assigned "${task.title}" in ${project.name}.`,
        link: `/projects/${projectId}/tasks?task=${task._id}`,
      });
    }
  }

  await logActivity({
    projectId,
    actorId: reporterId,
    action: 'task.created',
    entityType: 'task',
    entityId: task._id.toString(),
    metadata: { taskKey: task.taskKey, title: task.title },
  });

  emitToProject(projectId, 'task:created', task);
  return task;
}

export async function listProjectTasks(
  projectId: string,
  filters: {
    status?: string;
    priority?: string;
    assignee?: string;
    search?: string;
    overdue?: boolean;
    page: number;
    limit: number;
  },
) {
  const query: Record<string, unknown> = { projectId };
  if (filters.status) query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.assignee) query.assignees = filters.assignee;
  if (filters.overdue) {
    query.status = { $ne: 'done' };
    query.dueDate = { $lt: new Date() };
  }
  if (filters.search) {
    query.$or = [
      { title: new RegExp(filters.search, 'i') },
      { taskKey: new RegExp(filters.search, 'i') },
      { labels: new RegExp(filters.search, 'i') },
    ];
  }

  const skip = (filters.page - 1) * filters.limit;
  const [items, total] = await Promise.all([
    TaskModel.find(query)
      .sort({ status: 1, order: 1, createdAt: -1 })
      .skip(skip)
      .limit(filters.limit)
      .populate('assignees', 'name email avatarUrl')
      .populate('reporterId', 'name email avatarUrl')
      .populate('milestoneId', 'title status')
      .lean(),
    TaskModel.countDocuments(query),
  ]);

  return { items, total };
}

export async function listMyTasks(
  userId: string,
  filters: { projectId?: string; status?: string },
) {
  const query: Record<string, unknown> = { assignees: userId };
  if (filters.projectId) query.projectId = filters.projectId;
  if (filters.status) query.status = filters.status;

  return TaskModel.find(query)
    .sort({ dueDate: 1, priority: -1 })
    .populate('projectId', 'name key type')
    .populate('assignees', 'name email avatarUrl')
    .lean();
}

export async function getTaskDetail(taskId: string, userId: string, userRole: string) {
  await assertTaskProjectAccess(taskId, userId, userRole);

  const [task, subtasks, comments, dependencies, attachments] = await Promise.all([
    TaskModel.findById(taskId)
      .populate('assignees', 'name email avatarUrl')
      .populate('reporterId', 'name email avatarUrl')
      .populate('milestoneId', 'title status')
      .lean(),
    SubtaskModel.find({ taskId }).sort({ order: 1 }).lean(),
    TaskCommentModel.find({ taskId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name email avatarUrl')
      .lean(),
    TaskDependencyModel.find({ taskId })
      .populate('dependsOnTaskId', 'taskKey title status')
      .lean(),
    AttachmentModel.find({ taskId }).sort({ createdAt: -1 }).lean(),
  ]);

  return { ...task, subtasks, comments, dependencies, attachments };
}

export async function updateTask(
  taskId: string,
  userId: string,
  userRole: string,
  updates: Record<string, unknown>,
) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  Object.assign(task, updates);
  if (updates.status === 'done' && !task.completedAt) {
    task.completedAt = new Date();
  }
  await task.save();

  emitToProject(task.projectId.toString(), 'task:updated', task);
  return task;
}

export async function updateTaskStatus(
  taskId: string,
  userId: string,
  userRole: string,
  status: TaskStatus,
  order?: number,
  blockerReason?: string,
) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  const previousStatus = task.status;

  task.status = status;
  if (order !== undefined) task.order = order;
  if (blockerReason !== undefined) task.blockerReason = blockerReason;
  task.completedAt = status === 'done' ? new Date() : undefined;
  await task.save();

  for (const assigneeId of task.assignees) {
    const targetId = assigneeId.toString();
    if (targetId !== userId) {
      await createNotification({
        userId: targetId,
        projectId: task.projectId.toString(),
        type: 'task_status_changed',
        title: `${task.taskKey} moved to ${status.replace('_', ' ')}`,
        message: `"${task.title}" status changed from ${previousStatus} to ${status}.`,
        link: `/projects/${task.projectId}/tasks?task=${task._id}`,
      });
    }
  }

  await logActivity({
    projectId: task.projectId,
    actorId: userId,
    action: 'task.status_changed',
    entityType: 'task',
    entityId: task._id.toString(),
    metadata: { taskKey: task.taskKey, from: previousStatus, to: status },
  });

  emitToProject(task.projectId.toString(), 'task:status_changed', {
    taskId: task._id,
    taskKey: task.taskKey,
    status,
    order: task.order,
  });

  return task;
}

export async function assignTask(
  taskId: string,
  userId: string,
  userRole: string,
  assignees: string[],
) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  task.assignees = assignees as unknown as typeof task.assignees;
  await task.save();

  for (const targetId of assignees) {
    if (targetId !== userId) {
      await createNotification({
        userId: targetId,
        projectId: task.projectId.toString(),
        type: 'task_assigned',
        title: `Assigned to ${task.taskKey}`,
        message: `You were assigned to "${task.title}".`,
      });
    }
  }

  emitToProject(task.projectId.toString(), 'task:updated', task);
  return task;
}

export async function addComment(
  taskId: string,
  userId: string,
  userRole: string,
  content: string,
  mentions: string[] = [],
) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  const comment = await TaskCommentModel.create({
    taskId,
    authorId: userId,
    content,
    mentions,
  });

  const populated = await comment.populate('authorId', 'name email avatarUrl');

  for (const assigneeId of task.assignees) {
    const targetId = assigneeId.toString();
    if (targetId !== userId) {
      await createNotification({
        userId: targetId,
        projectId: task.projectId.toString(),
        type: 'task_comment',
        title: `New comment on ${task.taskKey}`,
        message: content.slice(0, 120),
      });
    }
  }

  emitToProject(task.projectId.toString(), 'task:comment_added', {
    taskId,
    comment: populated,
  });
  return populated;
}

export async function addDependency(
  taskId: string,
  userId: string,
  userRole: string,
  dependsOnTaskId: string,
  type: 'blocks' | 'blocked_by',
) {
  if (taskId === dependsOnTaskId) {
    throw new BadRequestError('A task cannot depend on itself');
  }
  await assertTaskProjectAccess(taskId, userId, userRole);
  return TaskDependencyModel.create({ taskId, dependsOnTaskId, type });
}

export async function addSubtask(
  taskId: string,
  userId: string,
  userRole: string,
  title: string,
  assigneeId?: string,
) {
  await assertTaskProjectAccess(taskId, userId, userRole);
  return SubtaskModel.create({ taskId, title, assigneeId });
}

export async function toggleSubtask(
  taskId: string,
  subtaskId: string,
  userId: string,
  userRole: string,
) {
  await assertTaskProjectAccess(taskId, userId, userRole);
  const subtask = await SubtaskModel.findOne({ _id: subtaskId, taskId });
  if (!subtask) throw new NotFoundError('Subtask not found');
  subtask.isCompleted = !subtask.isCompleted;
  await subtask.save();
  return subtask;
}

export async function addAttachment(
  taskId: string,
  userId: string,
  userRole: string,
  file: Express.Multer.File,
) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  const uploaded = await uploadBufferToCloudinary(
    file.buffer,
    `projects/${task.projectId}/tasks`,
    `${task.taskKey}-${Date.now()}-${file.originalname}`,
  );
  return AttachmentModel.create({
    projectId: task.projectId,
    taskId: task._id,
    uploadedBy: userId,
    filename: file.originalname,
    url: uploaded.url,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    cloudinaryPublicId: uploaded.publicId,
  });
}

export async function deleteTask(taskId: string, userId: string, userRole: string) {
  const task = await assertTaskProjectAccess(taskId, userId, userRole);
  await TaskModel.findByIdAndDelete(taskId);
  await SubtaskModel.deleteMany({ taskId });
  await TaskCommentModel.deleteMany({ taskId });
  await TaskDependencyModel.deleteMany({ $or: [{ taskId }, { dependsOnTaskId: taskId }] });
  emitToProject(task.projectId.toString(), 'task:deleted', { taskId });
  return { deleted: true };
}

// ─── Mentor Task Board ────────────────────────────────────────────────────────
// Returns all tasks from every project the mentor is a member of,
// grouped by status so the frontend can render a Kanban board.

export async function listMentorTasks(mentorId: string) {
  // Find all project memberships for this user (mentor can be in projects as 'mentor' role)
  const memberships = await ProjectMemberModel.find({ userId: mentorId }).lean();
  const projectIds = memberships.map((m) => m.projectId);

  if (projectIds.length === 0) return [];

  const tasks = await TaskModel.find({ projectId: { $in: projectIds } })
    .sort({ status: 1, priority: -1, dueDate: 1 })
    .populate('projectId', 'name key type')
    .populate('assignees', 'name email avatarUrl role')
    .populate('reporterId', 'name email avatarUrl')
    .lean();

  // Attach latest comments count
  const taskIds = tasks.map((t) => t._id);
  const commentCounts = await TaskCommentModel.aggregate([
    { $match: { taskId: { $in: taskIds } } },
    { $group: { _id: '$taskId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(commentCounts.map((c: { _id: unknown; count: number }) => [String(c._id), c.count]));

  return tasks.map((t) => ({
    ...t,
    commentCount: countMap.get(String(t._id)) ?? 0,
  }));
}

export async function listMentorTaskComments(taskId: string) {
  return TaskCommentModel.find({ taskId })
    .sort({ createdAt: 1 })
    .populate('authorId', 'name email avatarUrl role')
    .lean();
}
