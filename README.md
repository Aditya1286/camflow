# CampusFlow

**Plan Faster. Build Together. Ship on Time.**

CampusFlow is a student-first Hackathon and Capstone Project Management Platform built on the **MERN + TypeScript** stack, designed with a **Charcoal Grey (`#2A2A2A`)**, **Moonlit Silver (`#C0C0C0`)**, and **Signal Red (`#E63946`)** visual system.

---

## Core Capabilities

- **Authentication & RBAC**: Email/password, Google OAuth, JWT access tokens + rotating HttpOnly refresh cookies, email verification, password reset, and role-based permissions (`student`, `team_leader`, `mentor`, `admin`).
- **Project Management**: Dual-mode projects (`Hackathon` & `Capstone`), team memberships, Kanban/List/Timeline task boards, subtasks, dependencies, attachments, and milestones.
- **Hackathon Mode**: Server-synced 24h/36h/48h countdown timer, 9 default sprint milestones, emergency blocker alerts, and demo readiness percentage.
- **Capstone Defense Mode**: 10-phase academic workflow, Mentor review & phase approval portal, and submission readiness checklist.
- **GitHub Integration**: Official OAuth, REST API sync, HMAC-SHA256 verified idempotent webhooks, task-key linking (`CF-123`), and verifiable member contribution proof.
- **Team Risk Radar**: Explainable rule-based risk engine analyzing overdue tasks, workload imbalance, blocked dependencies, neglected milestones, deadline risk, and GitHub activity gaps.
- **Team Formation**: Teammate discovery and transparent skill-gap matching recommendations.
- **Analytics, PDF Reports & Real-Time**: Recharts dashboards, downloadable PDF reports (`pdfkit`), and Socket.IO live project rooms & notifications.

---

## Documentation

- [System Architecture & Roadmap](./docs/ARCHITECTURE.md)
- [MongoDB Database Schema (27 Models)](./docs/DATABASE.md)
- [REST API Specification](./docs/API.md)
- **Swagger UI**: Available at `http://localhost:5000/api-docs` when running the server.

---

## Local Development Setup

### Prerequisites
- Node.js 20+
- MongoDB 7+ (or Docker)

### 1. Environment Variables
Copy the example files and fill in your credentials:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 2. Install Dependencies
```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 3. Seed Development Data (Optional)
```bash
npm run seed
```
Demo login: `aditya@campusflow.dev` / `CampusFlow123!`

### 4. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
- Swagger Docs: `http://localhost:5000/api-docs`

---

## Docker Setup

```bash
docker compose up --build
```

---

## Testing & Verification

```bash
# Run backend Vitest + Supertest integration tests (uses mongodb-memory-server)
npm test

# Typecheck & build both server and client
npm run build
```

---

## Production Deployment Notes

1. Set `NODE_ENV=production`, strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (32+ chars), and a managed MongoDB URI (`MONGODB_URI`).
2. Configure `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`, and `GITHUB_WEBHOOK_SECRET` in your hosting environment.
3. Configure `CLOUDINARY_*` for file uploads and `SMTP_*` for transactional emails.
4. Build the backend (`npm run build --prefix server`) and serve `npm start --prefix server`, and deploy `client/dist` via Vercel, Netlify, or Nginx.
