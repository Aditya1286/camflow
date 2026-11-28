import { Router } from 'express';
import authRoutes from '../modules/auth/routes.js';
import usersRoutes from '../modules/users/routes.js';
import teamsRoutes from '../modules/teams/routes.js';
import projectsRoutes from '../modules/projects/routes.js';
import { projectTasksRouter, tasksRouter } from '../modules/tasks/routes.js';
import {
  milestonesRouter,
  projectMilestonesRouter,
} from '../modules/milestones/routes.js';
import {
  blockersRouter,
  hackathonsRouter,
  projectHackathonRouter,
} from '../modules/hackathon/routes.js';
import {
  capstonePhasesRouter,
  capstonesRouter,
  projectCapstoneRouter,
} from '../modules/capstone/routes.js';
import { githubRouter, projectGitHubRouter } from '../modules/github/routes.js';
import { projectRiskRouter } from '../modules/risk-radar/routes.js';
import notificationsRoutes from '../modules/notifications/routes.js';
import {
  analyticsRouter,
  projectAnalyticsRouter,
} from '../modules/analytics/routes.js';
import aiRoutes from '../modules/ai/routes.js';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', usersRoutes);
apiRouter.use('/teams', teamsRoutes);
apiRouter.use('/projects', projectsRoutes);

// Project-scoped nested routers
apiRouter.use('/projects/:projectId/tasks', projectTasksRouter);
apiRouter.use('/projects/:projectId/milestones', projectMilestonesRouter);
apiRouter.use('/projects/:projectId/hackathon', projectHackathonRouter);
apiRouter.use('/projects/:projectId/capstone', projectCapstoneRouter);
apiRouter.use('/projects/:projectId/github', projectGitHubRouter);
apiRouter.use('/projects/:projectId', projectRiskRouter);
apiRouter.use('/projects/:projectId', projectAnalyticsRouter);

// Top-level resource routers
apiRouter.use('/tasks', tasksRouter);
apiRouter.use('/milestones', milestonesRouter);
apiRouter.use('/hackathons', hackathonsRouter);
apiRouter.use('/blockers', blockersRouter);
apiRouter.use('/capstones', capstonesRouter);
apiRouter.use('/capstone-phases', capstonePhasesRouter);
apiRouter.use('/github', githubRouter);
apiRouter.use('/notifications', notificationsRoutes);
apiRouter.use('/analytics', analyticsRouter);
apiRouter.use('/ai', aiRoutes);

export default apiRouter;
