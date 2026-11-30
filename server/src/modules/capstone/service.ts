import { CapstonePhaseModel, DEFAULT_CAPSTONE_PHASES } from './model.js';
import { MentorFeedbackModel } from './feedback.model.js';
import { PhaseSubmissionModel } from './phaseSubmission.model.js';
import {
  DEFAULT_SUBMISSION_ITEMS,
  SubmissionChecklistModel,
} from '../submissions/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { createNotification } from '../notifications/service.js';
import { emitToProject } from '../../sockets/index.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';

export async function initCapstoneWorkspace(projectId: string) {
  const existingCount = await CapstonePhaseModel.countDocuments({ projectId });
  if (existingCount === 0) {
    await CapstonePhaseModel.insertMany(
      DEFAULT_CAPSTONE_PHASES.map((p) => ({
        projectId,
        phaseNumber: p.phaseNumber,
        name: p.name,
        status: 'not_started',
      })),
    );
  }

  let checklist = await SubmissionChecklistModel.findOne({ projectId });
  if (!checklist) {
    checklist = await SubmissionChecklistModel.create({
      projectId,
      items: DEFAULT_SUBMISSION_ITEMS.map((i) => ({
        key: i.key,
        label: i.label,
        completed: false,
      })),
    });
  }

  return getCapstoneWorkspace(projectId);
}

export async function getCapstoneWorkspace(projectId: string) {
  const [phases, feedback, checklist, submissions] = await Promise.all([
    CapstonePhaseModel.find({ projectId })
      .sort({ phaseNumber: 1 })
      .populate('assignedMembers', 'name email avatarUrl')
      .populate('approvedBy', 'name email')
      .lean(),
    MentorFeedbackModel.find({ projectId })
      .sort({ createdAt: -1 })
      .populate('mentorId', 'name email avatarUrl')
      .populate('phaseId', 'name phaseNumber')
      .lean(),
    SubmissionChecklistModel.findOne({ projectId }).lean(),
    PhaseSubmissionModel.find({ projectId })
      .sort({ createdAt: -1 })
      .populate('authorId', 'name email avatarUrl role')
      .lean(),
  ]);

  const items = checklist?.items ?? [];
  const completedCount = items.filter((i) => i.completed).length;
  const submissionReadinessPercentage =
    items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  // Group submissions by phaseId
  const submissionsByPhase: Record<string, typeof submissions> = {};
  for (const s of submissions) {
    const key = s.phaseId.toString();
    if (!submissionsByPhase[key]) submissionsByPhase[key] = [];
    submissionsByPhase[key].push(s);
  }

  return {
    phases: phases.map((p) => ({
      ...p,
      submissions: submissionsByPhase[p._id.toString()] ?? [],
    })),
    feedback,
    checklist: items,
    submissionReadiness: {
      total: items.length,
      completed: completedCount,
      percentage: submissionReadinessPercentage,
    },
  };
}

export async function upsertCapstonePhase(
  projectId: string,
  input: {
    phaseNumber?: number;
    name: string;
    description: string;
    status?: 'not_started' | 'in_progress' | 'pending_review' | 'changes_requested' | 'approved';
    dueDate?: Date;
    assignedMembers: string[];
  },
) {
  const count = await CapstonePhaseModel.countDocuments({ projectId });
  const phaseNumber = input.phaseNumber ?? count + 1;

  return CapstonePhaseModel.findOneAndUpdate(
    { projectId, phaseNumber },
    {
      projectId,
      phaseNumber,
      name: input.name,
      description: input.description,
      ...(input.status ? { status: input.status } : {}),
      ...(input.dueDate ? { dueDate: input.dueDate } : {}),
      assignedMembers: input.assignedMembers,
    },
    { upsert: true, new: true },
  );
}

export async function addMentorFeedback(
  projectId: string,
  mentorId: string,
  userRole: string,
  input: {
    phaseId?: string;
    feedback: string;
    actionRequired: 'none' | 'modifications_requested' | 'approved';
  },
) {
  if (!['mentor', 'admin'].includes(userRole)) {
    const member = await ProjectMemberModel.findOne({ projectId, userId: mentorId }).lean();
    if (!member || member.role !== 'mentor') {
      throw new ForbiddenError('Only mentors can submit mentor feedback');
    }
  }

  const entry = await MentorFeedbackModel.create({
    projectId,
    mentorId,
    phaseId: input.phaseId,
    feedback: input.feedback,
    actionRequired: input.actionRequired,
  });

  const members = await ProjectMemberModel.find({ projectId }).lean();
  for (const m of members) {
    if (m.userId.toString() !== mentorId) {
      await createNotification({
        userId: m.userId.toString(),
        projectId,
        type: 'mentor_feedback',
        title: 'New Mentor Feedback',
        message: input.feedback.slice(0, 150),
        link: `/projects/${projectId}/capstone`,
      });
    }
  }

  emitToProject(projectId, 'capstone:feedback_added', entry);
  return entry.populate('mentorId', 'name email avatarUrl');
}

export async function approveOrRequestChangesPhase(
  phaseId: string,
  actorId: string,
  userRole: string,
  status: 'approved' | 'changes_requested' | 'in_progress' | 'pending_review' | 'not_started',
  feedbackText?: string,
) {
  const phase = await CapstonePhaseModel.findById(phaseId);
  if (!phase) throw new NotFoundError('Capstone phase not found');

  const projectId = phase.projectId.toString();

  // Students/team-leaders can mark in_progress or pending_review; mentors/admin can approve/request_changes
  const isMentorOrAdmin = ['mentor', 'admin'].includes(userRole);
  if (!isMentorOrAdmin) {
    // Non-mentor can only move to in_progress or pending_review
    if (!['in_progress', 'pending_review'].includes(status)) {
      throw new ForbiddenError('Only mentors can approve or request changes on capstone phases');
    }
  }

  phase.status = status as typeof phase.status;
  if (status === 'approved') {
    phase.approvedBy = actorId as unknown as typeof phase.projectId;
    phase.approvedAt = new Date();
  }
  await phase.save();

  if (feedbackText) {
    await MentorFeedbackModel.create({
      projectId,
      phaseId: phase._id,
      mentorId: actorId,
      feedback: feedbackText,
      actionRequired: status === 'approved' ? 'approved' : 'modifications_requested',
    });
  }

  const members = await ProjectMemberModel.find({ projectId }).lean();
  for (const m of members) {
    if (m.userId.toString() !== actorId) {
      await createNotification({
        userId: m.userId.toString(),
        projectId,
        type: 'milestone_approved',
        title: `Phase "${phase.name}" ${status === 'approved' ? 'Approved ✓' : status === 'changes_requested' ? 'Needs Changes' : 'Updated'}`,
        message: feedbackText ?? `Phase ${phase.name} moved to ${status.replace(/_/g, ' ')}.`,
        link: `/projects/${projectId}/capstone`,
      });
    }
  }

  emitToProject(projectId, 'capstone:phase_updated', phase);
  return phase;
}

export async function updateSubmissionChecklist(
  projectId: string,
  userId: string,
  items: Array<{
    key: string;
    label: string;
    completed: boolean;
    artifactUrl: string;
    notes: string;
  }>,
) {
  const checklist = await SubmissionChecklistModel.findOneAndUpdate(
    { projectId },
    {
      items: items.map((i) => ({
        ...i,
        updatedBy: userId,
      })),
    },
    { upsert: true, new: true },
  );
  return checklist;
}

// ─── Phase Submissions (student notes + file links) ───────────────────────────

export async function addPhaseSubmission(
  phaseId: string,
  authorId: string,
  input: { content: string; fileUrl?: string; fileName?: string; fileType?: string },
) {
  const phase = await CapstonePhaseModel.findById(phaseId);
  if (!phase) throw new Error('Phase not found');

  const submission = await PhaseSubmissionModel.create({
    phaseId,
    projectId: phase.projectId,
    authorId,
    content: input.content,
    fileUrl: input.fileUrl ?? '',
    fileName: input.fileName ?? '',
    fileType: input.fileType ?? '',
  });

  // Auto-advance phase status to pending_review if it was not_started/in_progress
  if (phase.status === 'not_started' || phase.status === 'in_progress') {
    phase.status = 'pending_review';
    await phase.save();
  }

  return submission.populate('authorId', 'name email avatarUrl role');
}

export async function getPhaseSubmissions(phaseId: string) {
  return PhaseSubmissionModel.find({ phaseId })
    .sort({ createdAt: -1 })
    .populate('authorId', 'name email avatarUrl role')
    .lean();
}

// ─── Mentor Task Board ────────────────────────────────────────────────────────
// Returns tasks for all projects where user is a mentor (team member with role mentor)


