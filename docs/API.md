# CampusFlow — REST API Specification

**Base URL:** `/api/v1`  
**Interactive Docs:** `/api-docs` (Swagger / OpenAPI 3.0)

All responses follow a consistent envelope:
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100 }
}
```

## Endpoint Groups

### 1. Authentication (`/auth`)
- `POST /auth/register` — Register with name, email, password, role
- `POST /auth/login` — Authenticate and receive access token + HttpOnly refresh cookie
- `POST /auth/logout` — Revoke refresh session and clear cookie
- `POST /auth/refresh` — Rotate refresh token and issue new access token
- `POST /auth/forgot-password` — Generate password reset token & send email
- `POST /auth/reset-password` — Reset password using token
- `GET /auth/verify-email?token=...` — Verify email address
- `GET /auth/me` — Get current authenticated user
- `POST /auth/google` — Authenticate with Google OAuth ID token / profile

### 2. Users (`/users`)
- `GET /users/me` — Current user profile
- `PATCH /users/me` — Update profile, preferred roles, visibility, notification preferences, avatar
- `GET /users/:userId` — View user profile (respects public/private settings)
- `GET /users/:userId/activity` — User activity timeline
- `GET /users/:userId/contributions` — User contribution summary across projects
- `PATCH /users/me/skills` — Update technical skills & languages

### 3. Teams (`/teams`)
- `POST /teams` — Create a team
- `GET /teams` — List user's teams / public teams
- `GET /teams/discover` — Search teammates & teams by skills, languages, role, experience
- `GET /teams/recommendations` — Skill-gap matching recommendations with transparent match score
- `GET /teams/:teamId` — Team details
- `PATCH /teams/:teamId` — Update team
- `DELETE /teams/:teamId` — Delete team
- `POST /teams/:teamId/invite` — Invite user to team
- `POST /teams/:teamId/join` — Join public team or accept invitation
- `GET /teams/:teamId/members` — List team members
- `DELETE /teams/:teamId/members/:userId` — Remove team member

### 4. Projects (`/projects`)
- `POST /projects` — Create Hackathon or Capstone project (auto-initializes mode defaults)
- `GET /projects` — List projects user belongs to (with pagination, type/status filters)
- `GET /projects/:projectId` — Get project details
- `PATCH /projects/:projectId` — Update project
- `DELETE /projects/:projectId` — Archive or delete project
- `POST /projects/:projectId/members` — Add/invite project member or update role
- `GET /projects/:projectId/overview` — Aggregated project overview stats
- `GET /projects/:projectId/activity` — Project activity log
- `GET /projects/:projectId/analytics` — Project analytics metrics

### 5. Tasks & Milestones
- `POST /projects/:projectId/tasks` — Create task (auto-generates `taskKey` like `CF-12`)
- `GET /projects/:projectId/tasks` — List/filter tasks (status, priority, assignee, search, deadline)
- `GET /tasks/:taskId` — Get task with subtasks, comments, dependencies, attachments
- `PATCH /tasks/:taskId` — Update task fields
- `DELETE /tasks/:taskId` — Delete task
- `PATCH /tasks/:taskId/status` — Move task status (Kanban drag-and-drop + Socket.IO broadcast)
- `POST /tasks/:taskId/assign` — Assign/unassign members
- `POST /tasks/:taskId/comments` — Add comment
- `POST /tasks/:taskId/dependencies` — Add task dependency
- `POST /tasks/:taskId/attachments` — Upload attachment
- `POST /projects/:projectId/milestones` — Create milestone
- `GET /projects/:projectId/milestones` — List milestones
- `PATCH /milestones/:milestoneId` — Update milestone
- `DELETE /milestones/:milestoneId` — Delete milestone
- `PATCH /milestones/:milestoneId/status` — Update milestone status

### 6. Hackathon Mode (`/hackathons`)
- `POST /projects/:projectId/hackathon` — Initialize Hackathon workspace
- `GET /projects/:projectId/hackathon` — Get Hackathon workspace
- `PATCH /hackathons/:hackathonId` — Update hackathon config or readiness checklist
- `GET /hackathons/:hackathonId/countdown` — Server-synced remaining time
- `GET /hackathons/:hackathonId/readiness` — Demo readiness percentage & breakdown
- `POST /hackathons/:hackathonId/blockers` — Raise emergency blocker
- `PATCH /blockers/:blockerId` — Update/resolve blocker

### 7. Capstone Defense Mode (`/capstones`)
- `POST /projects/:projectId/capstone` — Initialize 10-phase Capstone workspace & submission checklist
- `GET /projects/:projectId/capstone` — Get Capstone phases, feedback, checklist
- `POST /capstones/:capstoneId/phases` — Add/update capstone phase
- `POST /capstones/:capstoneId/feedback` — Mentor feedback submission
- `PATCH /capstone-phases/:phaseId/approve` — Mentor approves/requests changes on phase
- `GET /capstones/:capstoneId/submission-readiness` — Submission readiness percentage & checklist

### 8. GitHub Integration (`/github`)
- `GET /github/connect` — Initiate GitHub OAuth flow
- `GET /github/callback` — Handle GitHub OAuth callback
- `DELETE /github/disconnect` — Disconnect GitHub account
- `GET /github/repositories` — List user's accessible GitHub repositories
- `POST /github/repositories/connect` — Connect repository to a project & trigger initial sync
- `DELETE /github/repositories/:repositoryId` — Disconnect repository
- `GET /projects/:projectId/github/activity` — Combined GitHub activity feed
- `GET /projects/:projectId/github/contributions` — Per-member contribution proof
- `GET /projects/:projectId/github/commits` — Paginated commits
- `GET /projects/:projectId/github/pull-requests` — Paginated PRs
- `GET /projects/:projectId/github/reviews` — Code reviews
- `GET /projects/:projectId/github/issues` — GitHub issues
- `POST /github/webhooks` — Receive & verify HMAC-SHA256 GitHub webhook events
- `POST /github/sync/:repositoryId` — Manual repository re-sync
- `POST /github/tasks/:taskId/link` — Link GitHub issue/PR/branch/commit to task

### 9. Risk Radar, Notifications & Analytics
- `GET /projects/:projectId/risks` — Rule-based risk analysis & factors
- `GET /projects/:projectId/health` — Overall project health score & status
- `GET /projects/:projectId/recommendations` — Actionable recommendations
- `GET /projects/:projectId/workload` — Per-member workload distribution
- `GET /notifications` — List user notifications
- `PATCH /notifications/:notificationId/read` — Mark notification read
- `PATCH /notifications/read-all` — Mark all read
- `DELETE /notifications/:notificationId` — Delete notification
- `GET /analytics/dashboard` — Personalized user dashboard metrics
- `GET /users/me/analytics` — Personal analytics
- `GET /projects/:projectId/reports/contributions` — Downloadable PDF contribution report
- `GET /projects/:projectId/reports/progress` — Downloadable PDF project progress report
- `GET /projects/:projectId/reports/submission` — Downloadable PDF hackathon/capstone submission report
