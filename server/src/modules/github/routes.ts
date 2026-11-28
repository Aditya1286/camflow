import { Router } from 'express';
import { authenticate, requireProjectRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as controller from './controller.js';
import { connectRepoSchema, linkTaskGitHubSchema } from './validation.js';

export const githubRouter = Router();

// Public webhook endpoint (verified via HMAC SHA-256 signature)
githubRouter.post('/webhooks', controller.webhook);

// Authenticated user-level GitHub OAuth & repository endpoints
githubRouter.use(authenticate);
githubRouter.get('/account', controller.account);
githubRouter.get('/connect', controller.connect);
githubRouter.get('/callback', controller.callback);
githubRouter.delete('/disconnect', controller.disconnect);
githubRouter.get('/repositories', controller.repositories);
githubRouter.post(
  '/repositories/connect',
  validate({ body: connectRepoSchema }),
  controller.connectRepository,
);
githubRouter.delete('/repositories/:repositoryId', controller.disconnectRepository);
githubRouter.post('/sync/:repositoryId', controller.syncRepository);
githubRouter.post(
  '/tasks/:taskId/link',
  validate({ body: linkTaskGitHubSchema }),
  controller.linkTask,
);

// Project-scoped GitHub read endpoints
export const projectGitHubRouter = Router({ mergeParams: true });
projectGitHubRouter.use(authenticate, requireProjectRole());
projectGitHubRouter.get('/activity', controller.projectActivity);
projectGitHubRouter.get('/contributions', controller.projectContributions);
projectGitHubRouter.get('/commits', controller.projectCommits);
projectGitHubRouter.get('/pull-requests', controller.projectPullRequests);
projectGitHubRouter.get('/reviews', controller.projectReviews);
projectGitHubRouter.get('/issues', controller.projectIssues);
