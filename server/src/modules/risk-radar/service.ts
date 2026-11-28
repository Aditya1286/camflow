import { ProjectModel } from '../projects/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { TaskModel } from '../tasks/model.js';
import { TaskDependencyModel } from '../tasks/dependency.model.js';
import { MilestoneModel } from '../milestones/model.js';
import { BlockerModel } from '../hackathon/blocker.model.js';
import { GitHubCommitModel } from '../github/commit.model.js';
import { GitHubRepositoryModel } from '../github/repository.model.js';
import { NotFoundError } from '../../utils/errors.js';
import type { RiskLevel } from '../../types/shared.js';

export interface RiskFactor {
  id: string;
  category:
    | 'overdue_tasks'
    | 'workload_imbalance'
    | 'blocked_dependencies'
    | 'neglected_milestones'
    | 'deadline_risk'
    | 'github_activity_gap';
  title: string;
  severity: RiskLevel;
  explanation: string;
  affectedItems: Array<{ id: string; label: string }>;
  recommendation: string;
}

export async function analyzeProjectRisks(projectId: string) {
  const [project, tasks, members, milestones, blockers, repos] = await Promise.all([
    ProjectModel.findById(projectId).lean(),
    TaskModel.find({ projectId }).populate('assignees', 'name email').lean(),
    ProjectMemberModel.find({ projectId }).populate('userId', 'name email').lean(),
    MilestoneModel.find({ projectId }).lean(),
    BlockerModel.find({ projectId, status: { $ne: 'resolved' } }).lean(),
    GitHubRepositoryModel.find({ projectId }).lean(),
  ]);

  if (!project) throw new NotFoundError('Project not found');

  const now = new Date();
  const factors: RiskFactor[] = [];

  // 1. Overdue tasks
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < now,
  );
  if (overdueTasks.length > 0) {
    const severity: RiskLevel =
      overdueTasks.length >= 5
        ? 'critical'
        : overdueTasks.length >= 3
          ? 'high'
          : 'medium';
    factors.push({
      id: 'overdue_tasks',
      category: 'overdue_tasks',
      title: `${overdueTasks.length} Overdue Task(s)`,
      severity,
      explanation: `${overdueTasks.length} active task(s) have passed their due date without completion.`,
      affectedItems: overdueTasks.slice(0, 8).map((t) => ({
        id: t._id.toString(),
        label: `${t.taskKey}: ${t.title}`,
      })),
      recommendation: 'Reprioritize overdue tasks, adjust scope, or reassign blockers.',
    });
  }

  // 2. Workload imbalance
  const workloadMap = new Map<string, { name: string; activeTasks: number; hours: number }>();
  for (const m of members) {
    const userObj = m.userId as unknown as { _id: unknown; name?: string } | null;
    if (userObj?._id) {
      workloadMap.set(String(userObj._id), {
        name: userObj.name ?? 'Member',
        activeTasks: 0,
        hours: 0,
      });
    }
  }
  for (const t of tasks) {
    if (t.status === 'done') continue;
    for (const a of t.assignees) {
      const aObj = a as unknown as { _id?: unknown; name?: string };
      const id = String(aObj?._id ?? a);
      const entry = workloadMap.get(id);
      if (entry) {
        entry.activeTasks += 1;
        entry.hours += t.estimatedHours || 2;
      }
    }
  }
  const counts = Array.from(workloadMap.values());
  if (counts.length >= 2) {
    const maxMember = counts.reduce((a, b) => (a.activeTasks > b.activeTasks ? a : b));
    const minMember = counts.reduce((a, b) => (a.activeTasks < b.activeTasks ? a : b));
    if (maxMember.activeTasks - minMember.activeTasks >= 3) {
      factors.push({
        id: 'workload_imbalance',
        category: 'workload_imbalance',
        title: 'Team Workload Imbalance',
        severity: maxMember.activeTasks - minMember.activeTasks >= 5 ? 'high' : 'medium',
        explanation: `${maxMember.name} has ${maxMember.activeTasks} active tasks while ${minMember.name} has ${minMember.activeTasks}.`,
        affectedItems: [
          { id: 'max', label: `${maxMember.name}: ${maxMember.activeTasks} tasks` },
          { id: 'min', label: `${minMember.name}: ${minMember.activeTasks} tasks` },
        ],
        recommendation: `Reassign 1–2 tasks from ${maxMember.name} to ${minMember.name} to balance delivery.`,
      });
    }
  }

  // 3. Blocked tasks & dependencies
  const taskIds = tasks.map((t) => t._id);
  const deps = await TaskDependencyModel.find({ taskId: { $in: taskIds } })
    .populate('dependsOnTaskId', 'taskKey title status')
    .lean();
  const blockedByIncomplete = deps.filter((d) => {
    const target = d.dependsOnTaskId as unknown as { status?: string } | null;
    return target && target.status !== 'done';
  });
  const blockedTasks = tasks.filter((t) => t.status === 'blocked');

  if (blockedTasks.length > 0 || blockedByIncomplete.length > 0 || blockers.length > 0) {
    const hasCriticalBlocker = blockers.some((b) => b.severity === 'critical');
    factors.push({
      id: 'blocked_dependencies',
      category: 'blocked_dependencies',
      title: 'Active Blockers & Dependency Bottlenecks',
      severity: hasCriticalBlocker ? 'critical' : 'high',
      explanation: `${blockedTasks.length} task(s) marked blocked, ${blockedByIncomplete.length} waiting on dependencies, and ${blockers.length} open emergency blocker(s).`,
      affectedItems: [
        ...blockedTasks.map((t) => ({ id: t._id.toString(), label: `${t.taskKey}: ${t.title}` })),
        ...blockers.map((b) => ({ id: b._id.toString(), label: `Blocker: ${b.title}` })),
      ],
      recommendation: 'Resolve critical blockers immediately and unblock upstream dependency tasks.',
    });
  }

  // 4. Neglected milestones
  const staleThreshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const neglectedMilestones = milestones.filter(
    (m) =>
      m.status === 'not_started' &&
      ((m.dueDate && new Date(m.dueDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)) ||
        new Date(m.updatedAt) < staleThreshold),
  );
  if (neglectedMilestones.length > 0) {
    factors.push({
      id: 'neglected_milestones',
      category: 'neglected_milestones',
      title: `${neglectedMilestones.length} Neglected Milestone(s)`,
      severity: 'medium',
      explanation: `${neglectedMilestones.length} milestone(s) have not been started or updated recently.`,
      affectedItems: neglectedMilestones.map((m) => ({
        id: m._id.toString(),
        label: m.title,
      })),
      recommendation: 'Prioritize incomplete milestones and link upcoming tasks to them.',
    });
  }

  // 5. Deadline risk
  const daysToDeadline =
    (new Date(project.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  const incompleteTasks = tasks.filter((t) => t.status !== 'done').length;
  const completionPct =
    tasks.length > 0 ? Math.round(((tasks.length - incompleteTasks) / tasks.length) * 100) : 0;

  if (daysToDeadline <= 5 && completionPct < 75 && tasks.length > 0) {
    factors.push({
      id: 'deadline_risk',
      category: 'deadline_risk',
      title: 'Approaching Deadline with Incomplete Scope',
      severity: daysToDeadline <= 2 ? 'critical' : 'high',
      explanation: `Only ${Math.max(0, Math.ceil(daysToDeadline))} day(s) remain until deadline with ${completionPct}% task completion.`,
      affectedItems: [{ id: projectId, label: `${incompleteTasks} remaining tasks` }],
      recommendation: 'Freeze non-essential scope, focus on core deliverables, and schedule final testing.',
    });
  }

  // 6. GitHub activity gap (contextualized — acknowledges non-GitHub work)
  if (repos.length > 0) {
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const recentCommits = await GitHubCommitModel.countDocuments({
      projectId,
      committedAt: { $gte: fiveDaysAgo },
    });
    if (recentCommits === 0) {
      factors.push({
        id: 'github_activity_gap',
        category: 'github_activity_gap',
        title: 'No Recent GitHub Commits (5+ Days)',
        severity: 'low',
        explanation:
          'Connected repositories show 0 commits in the last 5 days (note: design, research, or documentation work may occur outside GitHub).',
        affectedItems: repos.map((r) => ({ id: r._id.toString(), label: r.fullName })),
        recommendation: 'Verify team branches are pushed and sync the repository if commits were made locally.',
      });
    }
  }

  // Compute overall risk & health score
  const severityWeights: Record<RiskLevel, number> = {
    low: 10,
    medium: 20,
    high: 35,
    critical: 50,
  };
  const penalty = Math.min(
    95,
    factors.reduce((sum, f) => sum + severityWeights[f.severity], 0),
  );
  const healthScore = Math.max(5, 100 - penalty);

  let overallRisk: RiskLevel = 'low';
  if (factors.some((f) => f.severity === 'critical') || healthScore < 40) {
    overallRisk = 'critical';
  } else if (factors.some((f) => f.severity === 'high') || healthScore < 65) {
    overallRisk = 'high';
  } else if (factors.length > 0) {
    overallRisk = 'medium';
  }

  return {
    projectId,
    overallRisk,
    healthScore,
    factors,
    workload: Array.from(workloadMap.entries()).map(([userId, data]) => ({
      userId,
      ...data,
    })),
    analyzedAt: new Date(),
  };
}
