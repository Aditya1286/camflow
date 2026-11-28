import { ProjectModel } from '../projects/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { TaskModel } from '../tasks/model.js';
import { MilestoneModel } from '../milestones/model.js';
import { GitHubCommitModel } from '../github/commit.model.js';
import { GitHubPullRequestModel } from '../github/pullRequest.model.js';
import { ContributionRecordModel } from '../github/contributionRecord.model.js';
import { ActivityLogModel } from './activityLog.model.js';
import { NotificationModel } from '../notifications/model.js';
import { HackathonModel } from '../hackathon/model.js';
import { SubmissionChecklistModel } from '../submissions/model.js';
import { NotFoundError } from '../../utils/errors.js';

export async function getDashboardAnalytics(userId: string) {
  const memberships = await ProjectMemberModel.find({ userId }).lean();
  const projectIds = memberships.map((m) => m.projectId);

  const now = new Date();
  const [projects, assignedTasks, unreadNotifications, recentActivity, recentCommits, myContributions] =
    await Promise.all([
      ProjectModel.find({ _id: { $in: projectIds } }).lean(),
      TaskModel.find({ assignees: userId })
        .populate('projectId', 'name key type')
        .sort({ dueDate: 1 })
        .lean(),
      NotificationModel.find({ userId, isRead: false })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      ActivityLogModel.find({ projectId: { $in: projectIds } })
        .sort({ createdAt: -1 })
        .limit(15)
        .populate('actorId', 'name avatarUrl')
        .populate('projectId', 'name key')
        .lean(),
      GitHubCommitModel.find({ projectId: { $in: projectIds } })
        .sort({ committedAt: -1 })
        .limit(10)
        .populate('projectId', 'name key')
        .lean(),
      ContributionRecordModel.find({ userId }).lean(),
    ]);

  const upcomingMilestones = await MilestoneModel.find({
    projectId: { $in: projectIds },
    status: { $ne: 'completed' },
  })
    .sort({ dueDate: 1 })
    .limit(8)
    .populate('projectId', 'name key')
    .lean();

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === 'active').length;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;

  const totalAssignedTasks = assignedTasks.length;
  const completedAssignedTasks = assignedTasks.filter((t) => t.status === 'done').length;
  const pendingTasks = assignedTasks.filter((t) => t.status !== 'done').length;
  const overdueTasks = assignedTasks.filter(
    (t) => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < now,
  ).length;

  const personalContributionStats = myContributions.reduce(
    (acc, c) => ({
      commits: acc.commits + c.commitsCount,
      prsMerged: acc.prsMerged + c.prsMerged,
      reviews: acc.reviews + c.reviewsCount,
      issuesResolved: acc.issuesResolved + c.issuesResolved,
    }),
    { commits: 0, prsMerged: 0, reviews: 0, issuesResolved: 0 },
  );

  return {
    summary: {
      totalProjects,
      activeProjects,
      completedProjects,
      assignedTasks: totalAssignedTasks,
      completedAssignedTasks,
      pendingTasks,
      overdueTasks,
    },
    personalContributionStats,
    upcomingDeadlines: projects
      .filter((p) => p.status === 'active' && new Date(p.deadline) >= now)
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 5),
    assignedTasksList: assignedTasks.slice(0, 20),
    upcomingMilestones,
    recentGitHubActivity: recentCommits,
    teamActivity: recentActivity,
    notifications: unreadNotifications,
  };
}

export async function getProjectAnalytics(projectId: string) {
  const project = await ProjectModel.findById(projectId).lean();
  if (!project) throw new NotFoundError('Project not found');

  const [tasks, milestones, commits, prs, contributions, hackathon, checklist] =
    await Promise.all([
      TaskModel.find({ projectId }).populate('assignees', 'name').lean(),
      MilestoneModel.find({ projectId }).lean(),
      GitHubCommitModel.find({ projectId }).sort({ committedAt: 1 }).lean(),
      GitHubPullRequestModel.find({ projectId }).lean(),
      ContributionRecordModel.find({ projectId })
        .populate('userId', 'name email avatarUrl')
        .lean(),
      HackathonModel.findOne({ projectId }).lean(),
      SubmissionChecklistModel.findOne({ projectId }).lean(),
    ]);

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < now,
  ).length;

  const statusBreakdown = ['backlog', 'todo', 'in_progress', 'in_review', 'blocked', 'done'].map(
    (status) => ({
      status,
      count: tasks.filter((t) => t.status === status).length,
    }),
  );

  // Commits over time (grouped by YYYY-MM-DD)
  const commitsByDayMap = new Map<string, number>();
  for (const c of commits) {
    const day = new Date(c.committedAt).toISOString().slice(0, 10);
    commitsByDayMap.set(day, (commitsByDayMap.get(day) ?? 0) + 1);
  }
  const commitsTimeline = Array.from(commitsByDayMap.entries()).map(([date, count]) => ({
    date,
    commits: count,
  }));

  const demoReadinessPct = hackathon
    ? Math.round(
        (hackathon.demoReadinessChecklist.filter((i) => i.completed).length /
          Math.max(1, hackathon.demoReadinessChecklist.length)) *
          100,
      )
    : null;

  const submissionReadinessPct = checklist
    ? Math.round(
        (checklist.items.filter((i) => i.completed).length /
          Math.max(1, checklist.items.length)) *
          100,
      )
    : null;

  return {
    project,
    metrics: {
      taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      milestoneCompletionRate:
        milestones.length > 0
          ? Math.round(
              (milestones.filter((m) => m.status === 'completed').length / milestones.length) *
                100,
            )
          : 0,
      overdueTaskPercentage:
        totalTasks > 0 ? Math.round((overdueTasks / totalTasks) * 100) : 0,
      totalCommits: commits.length,
      totalPrs: prs.length,
      mergedPrs: prs.filter((p) => p.state === 'merged').length,
      demoReadinessPct,
      submissionReadinessPct,
    },
    statusBreakdown,
    commitsTimeline,
    contributions,
  };
}
