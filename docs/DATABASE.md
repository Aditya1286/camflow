# CampusFlow — MongoDB Database Schema

All collections use Mongoose with `timestamps: true` (`createdAt`, `updatedAt`), strict TypeScript interfaces, and indexed foreign keys.

## Collections (27 Models)

1. **`User`**: `name`, `email` (unique), `passwordHash`, `role` (`student | team_leader | mentor | admin`), `avatarUrl`, `bio`, `skills[]`, `preferredLanguages[]`, `preferredRoles[]`, `experienceLevel`, `isEmailVerified`, `emailVerificationToken`, `resetPasswordToken`, `resetPasswordExpires`, `googleId`, `isPublicProfile`, `notificationPreferences`.
2. **`RefreshSession`**: `userId` (ref User), `tokenHash` (unique), `expiresAt` (TTL index), `userAgent`, `ipAddress`, `revokedAt`.
3. **`Project`**: `name`, `key` (unique short prefix e.g. `CF`, `NX`), `description`, `type` (`hackathon | capstone`), `category`, `mode` (`remote | hybrid | onsite`), `techStack[]`, `ownerId` (ref User), `startDate`, `deadline`, `visibility` (`public | private | team`), `status` (`planning | active | completed | archived`), `bannerUrl`, `objectives[]`, `autoTransitionOnPrMerge` (boolean).
4. **`Team`**: `name`, `description`, `leaderId` (ref User), `projectInterests[]`, `preferredTechStack[]`, `requiredRoles[]`, `maxSize`, `visibility` (`public | private`), `members[]` (`userId`, `role`, `joinedAt`).
5. **`TeamInvitation`**: `teamId` (ref Team), `projectId` (optional ref Project), `inviterId` (ref User), `inviteeId` (ref User), `role`, `status` (`pending | accepted | rejected | expired`), `message`.
6. **`ProjectMember`**: `projectId` (ref Project), `userId` (ref User), `role` (`owner | leader | member | mentor | viewer`), `permissions[]`, `joinedAt`. Compound unique index `(projectId, userId)`.
7. **`Task`**: `projectId` (ref Project), `taskKey` (e.g. `CF-1`, unique per project), `title`, `description`, `assignees[]` (ref User), `reporterId` (ref User), `priority` (`low | medium | high | urgent`), `status` (`backlog | todo | in_progress | in_review | blocked | done`), `startDate`, `dueDate`, `estimatedHours`, `actualHours`, `labels[]`, `milestoneId` (ref Milestone), `blockerReason`, `githubIssueNumber`, `githubBranch`, `githubPrNumber`, `order`.
8. **`Subtask`**: `taskId` (ref Task), `title`, `isCompleted`, `assigneeId` (ref User), `order`.
9. **`TaskComment`**: `taskId` (ref Task), `authorId` (ref User), `content`, `mentions[]`.
10. **`TaskDependency`**: `taskId` (ref Task), `dependsOnTaskId` (ref Task), `type` (`blocks | blocked_by`). Compound unique index `(taskId, dependsOnTaskId)`.
11. **`Milestone`**: `projectId` (ref Project), `title`, `description`, `dueDate`, `status` (`not_started | in_progress | completed | delayed`), `order`, `isDefault`, `completedAt`.
12. **`Hackathon`**: `projectId` (ref Project, unique), `eventName`, `durationHours` (`24 | 36 | 48`), `startTime`, `endTime`, `submissionDeadline`, `demoReadinessChecklist[]` (`key`, `label`, `completed`, `updatedBy`), `finalReportSummary`.
13. **`CapstonePhase`**: `projectId` (ref Project), `phaseNumber` (1–10), `name`, `description`, `status` (`not_started | in_progress | pending_review | changes_requested | approved`), `dueDate`, `assignedMembers[]`, `documents[]` (`title`, `url`, `uploadedBy`), `approvedBy` (ref User), `approvedAt`.
14. **`MentorFeedback`**: `projectId` (ref Project), `phaseId` (optional ref CapstonePhase), `mentorId` (ref User), `feedback`, `actionRequired` (`none | modifications_requested | approved`), `resolved`.
15. **`GitHubAccount`**: `userId` (ref User, unique), `githubUserId` (unique), `username`, `avatarUrl`, `profileUrl`, `accessToken` (select: false), `refreshToken` (select: false), `tokenExpiresAt`, `scopes[]`, `connectedAt`.
16. **`GitHubRepository`**: `projectId` (ref Project), `connectedBy` (ref User), `githubRepoId`, `owner`, `name`, `fullName` (unique per project), `description`, `defaultBranch`, `isPrivate`, `language`, `stars`, `forks`, `openIssuesCount`, `openPrsCount`, `lastSyncedAt`, `repoUpdatedAt`, `webhookId`.
17. **`GitHubCommit`**: `repositoryId` (ref GitHubRepository), `projectId` (ref Project), `sha`, `message`, `authorName`, `authorEmail`, `authorUsername`, `committerName`, `branch`, `committedAt`, `url`, `additions`, `deletions`, `filesChanged`, `linkedTaskId` (ref Task). Compound unique `(repositoryId, sha)`.
18. **`GitHubPullRequest`**: `repositoryId` (ref GitHubRepository), `projectId` (ref Project), `prNumber`, `title`, `description`, `authorUsername`, `reviewers[]`, `state` (`open | closed | merged`), `headBranch`, `baseBranch`, `createdAtGh`, `mergedAtGh`, `changedFiles`, `additions`, `deletions`, `url`, `linkedTaskId` (ref Task). Compound unique `(repositoryId, prNumber)`.
19. **`GitHubReview`**: `repositoryId` (ref GitHubRepository), `projectId` (ref Project), `prNumber`, `githubReviewId`, `reviewerUsername`, `state` (`APPROVED | CHANGES_REQUESTED | COMMENTED`), `body`, `submittedAt`.
20. **`GitHubIssue`**: `repositoryId` (ref GitHubRepository), `projectId` (ref Project), `issueNumber`, `title`, `creatorUsername`, `assignees[]`, `labels[]`, `state` (`open | closed`), `url`, `linkedTaskId` (ref Task). Compound unique `(repositoryId, issueNumber)`.
21. **`GitHubWebhookEvent`**: `deliveryId` (unique), `eventType`, `repositoryFullName`, `payloadHash`, `status` (`received | processed | failed`), `errorMessage`, `processedAt`.
22. **`ContributionRecord`**: `projectId` (ref Project), `userId` (ref User), `githubUsername`, `commitsCount`, `prsCreated`, `prsMerged`, `reviewsCount`, `issuesResolved`, `additions`, `deletions`, `filesChanged`, `lastActivityAt`. Compound unique `(projectId, githubUsername)`.
23. **`Blocker`**: `projectId` (ref Project), `hackathonId` (optional ref Hackathon), `title`, `description`, `severity` (`low | medium | high | critical`), `status` (`open | investigating | resolved`), `reportedBy` (ref User), `assignedTo` (ref User), `comments[]` (`authorId`, `text`, `createdAt`), `resolvedAt`.
24. **`Notification`**: `userId` (ref User), `projectId` (optional ref Project), `type`, `title`, `message`, `link`, `isRead`, `readAt`.
25. **`ActivityLog`**: `projectId` (optional ref Project), `actorId` (ref User), `action`, `entityType`, `entityId`, `metadata` (Mixed).
26. **`SubmissionChecklist`**: `projectId` (ref Project, unique), `items[]` (`key`, `label`, `completed`, `artifactUrl`, `notes`, `updatedBy`).
27. **`Attachment`**: `projectId` (ref Project), `taskId` (optional ref Task), `uploadedBy` (ref User), `filename`, `url`, `mimeType`, `sizeBytes`, `cloudinaryPublicId`.
