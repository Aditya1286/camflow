# CampusFlow — System Architecture & Development Roadmap

> **Tagline:** Plan Faster. Build Together. Ship on Time.

## 1. System Overview

CampusFlow is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) TypeScript monorepo platform purpose-built for college students, hackathon teams, student developers, and academic mentors.

Core execution loop:
**Build → Collaborate → Track Contributions → Identify Risks → Complete → Submit**

### Visual Identity & Theme
- **Charcoal Grey (`#2A2A2A`)**: Primary dark surface, sidebar, cards, and structural containers (`#1E1E1E` deep canvas, `#2A2A2A` elevated card, `#363636` border/hover).
- **Moonlit Silver (`#C0C0C0`)**: Primary typography, crisp metadata, subtle metallic dividers, and secondary accents (`#E5E5E5` high-emphasis text, `#C0C0C0` body/labels, `#8E8E8E` muted).
- **Signal Red (`#E63946` / `#EF233C`)**: Primary call-to-action, active navigation indicators, critical blockers, risk radar alerts, and live hackathon countdown highlights.
- Supports both **Charcoal Dark Mode (default)** and **Silver Light Mode** with persistent user preference.

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        CLIENT (React + Vite + TS)                       │
│  React Router v7 │ TanStack Query │ Zustand │ Tailwind CSS │ Socket.IO  │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ HTTPS REST (/api/v1)                    │ WebSocket
                ▼                                         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     SERVER (Node.js + Express + TS)                     │
│  Helmet │ CORS │ Rate Limiter │ Zod Validation │ JWT + HttpOnly Cookie  │
│  ┌─────────────┬──────────────┬──────────────┬───────────────────────┐  │
│  │ Auth/Users  │ Projects/    │ Hackathon/   │ Risk Radar/Analytics/ │  │
│  │ Teams       │ Tasks/Miles. │ Capstone     │ Notifications/PDF     │  │
│  └─────────────┴──────────────┴──────────────┴───────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │           GitHub Integration Engine (OAuth + REST + Webhooks)     │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└───────┬──────────────────────────┬──────────────────────────┬───────────┘
        │ Mongoose ODM             │ GitHub API / OAuth       │ SDKs
        ▼                          ▼                          ▼
┌───────────────┐          ┌───────────────┐          ┌───────────────────┐
│    MongoDB    │          │  GitHub.com   │          │ Cloudinary / SMTP │
└───────────────┘          └───────────────┘          └───────────────────┘
```

### Key Architectural Principles
1. **Strict TypeScript**: Shared domain types in `shared/types/` consumed by both `client/` and `server/`. Zero unnecessary `any`.
2. **Modular Backend**: Each domain (`auth`, `users`, `projects`, `teams`, `tasks`, `milestones`, `hackathon`, `capstone`, `github`, `risk-radar`, `analytics`, `notifications`, `submissions`) encapsulates `model.ts`, `validation.ts`, `service.ts`, `controller.ts`, and `routes.ts`.
3. **Security-First**:
   - Access tokens (15m) + rotating Refresh tokens (7d) stored in `HttpOnly`, `SameSite=Lax` cookies and backed by `RefreshSession` collection.
   - GitHub OAuth tokens encrypted/stored strictly server-side; never returned in API responses or exposed to `client/`.
   - GitHub Webhooks verified via `X-Hub-Signature-256` HMAC-SHA256 using raw request body and processed idempotently via `X-GitHub-Delivery` event IDs.
   - Role-based access control (RBAC) at both platform level (`student`, `team_leader`, `mentor`, `admin`) and project level (`owner`, `leader`, `member`, `mentor`, `viewer`).
4. **Real-Time Collaboration**: Socket.IO server with JWT handshake authentication and project-scoped rooms (`project:<projectId>`, `user:<userId>`), enforcing membership authorization before room join.

---

## 3. GitHub Integration Architecture

1. **OAuth Flow**:
   - `GET /api/v1/github/connect` generates a cryptographically random `state` token (stored in signed HttpOnly cookie / short-lived store) and redirects to GitHub OAuth (`read:user`, `user:email`, `repo` least-privilege scopes).
   - `GET /api/v1/github/callback` validates `state`, exchanges `code` for access token, fetches GitHub user profile, and stores encrypted/protected credentials in `GitHubAccount`.
2. **Repository Connection & Initial Sync**:
   - `POST /api/v1/github/repositories/connect` links a GitHub repository to a CampusFlow project, fetches repo metadata, recent commits, pull requests, reviews, and issues with pagination and rate-limit awareness (`X-RateLimit-Remaining`).
3. **Idempotent Webhook Pipeline**:
   - `POST /api/v1/github/webhooks` verifies HMAC-SHA256 signature against `GITHUB_WEBHOOK_SECRET`, checks `GitHubWebhookEvent` for `deliveryId` uniqueness, persists raw event metadata, and dispatches handlers for `push`, `pull_request`, `pull_request_review`, `issues`, `issue_comment`, `create`, and `delete`.
4. **Task-to-GitHub Linking**:
   - Automatic detection of task keys (e.g. `CF-123` or `feature/CF-123-auth` or `Fixes CF-123`) in branch names, PR titles/descriptions, and commit messages, plus explicit manual linking via `POST /api/v1/github/tasks/:taskId/link`.
   - Merging a linked PR can optionally transition the task to `In Review` or `Done` based on project settings; commits alone never auto-complete tasks.

---

## 4. Phased Development Roadmap

1. **Phase 1 — Foundation**: Monorepo setup, TypeScript configs, Express + MongoDB connection, Tailwind v4 Charcoal/Silver/Red theme, Auth + JWT refresh rotation, reusable UI primitives.
2. **Phase 2 — Core Project Management**: User profiles, Teams & Skill-matching discovery, Projects CRUD, Memberships, Tasks (Kanban/List/Calendar/Timeline/My Tasks), Milestones.
3. **Phase 3 — GitHub Integration**: OAuth, Repository connection, REST sync, Webhook receiver with HMAC-SHA256 & idempotency, Contribution timelines & proof.
4. **Phase 4 — Specialized Workspaces**: Hackathon Mode (server-synced countdown, 9 default milestones, emergency blockers, demo readiness) & Capstone Defense Mode (10 academic phases, Mentor Dashboard, submission checklist).
5. **Phase 5 — Intelligence & Analytics**: Rule-based Team Risk Radar, Workload balancing, Analytics charts, PDF report generation (`pdfkit`).
6. **Phase 6 — Real-Time Features**: Socket.IO rooms, live notifications, activity logs, blocker alerts.
7. **Phase 7 — Production Readiness**: Swagger/OpenAPI docs, Vitest/Supertest suite, Docker & Docker Compose, seed script, README & deployment guide.
