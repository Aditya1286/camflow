import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';

let mongod: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('CampusFlow API Integration', () => {
  let accessToken = '';
  let projectId = '';
  let taskId = '';
  let hackathonId = '';

  it('registers, logs in, and fetches current user', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Leader',
      email: 'leader@campusflow.test',
      password: 'Password123!',
      role: 'team_leader',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    accessToken = reg.body.data.accessToken;

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('leader@campusflow.test');
  });

  it('creates a Hackathon project with auto-initialized milestones and readiness checklist', async () => {
    const now = new Date();
    const deadline = new Date(now.getTime() + 36 * 60 * 60 * 1000);

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'HackSprint',
        key: 'HS',
        type: 'hackathon',
        startDate: now.toISOString(),
        deadline: deadline.toISOString(),
        hackathonDurationHours: 36,
      });

    expect(res.status).toBe(201);
    projectId = res.body.data._id;

    const hackRes = await request(app)
      .get(`/api/v1/projects/${projectId}/hackathon`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(hackRes.status).toBe(200);
    expect(hackRes.body.data.milestones.length).toBe(9);
    expect(hackRes.body.data.readiness.total).toBe(8);
    hackathonId = hackRes.body.data.hackathon._id;
  });

  it('creates tasks, updates status, and computes Risk Radar', async () => {
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const taskRes = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Build Auth Module',
        priority: 'urgent',
        dueDate: pastDate.toISOString(),
      });

    expect(taskRes.status).toBe(201);
    expect(taskRes.body.data.taskKey).toBe('HS-1');
    taskId = taskRes.body.data._id;

    const statusRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'in_progress' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('in_progress');

    const riskRes = await request(app)
      .get(`/api/v1/projects/${projectId}/risks`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(riskRes.status).toBe(200);
    expect(riskRes.body.data.factors.some((f: { category: string }) => f.category === 'overdue_tasks')).toBe(true);
  });

  it('raises and resolves an emergency blocker', async () => {
    const blockerRes = await request(app)
      .post(`/api/v1/hackathons/${hackathonId}/blockers`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Database connection timeout',
        description: 'MongoDB cluster unreachable on staging',
        severity: 'critical',
      });
    expect(blockerRes.status).toBe(201);
    const blockerId = blockerRes.body.data._id;

    const resolveRes = await request(app)
      .patch(`/api/v1/blockers/${blockerId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'resolved', comment: 'Fixed firewall rule' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
  });

  it('processes GitHub webhooks idempotently', async () => {
    const payload = {
      ref: 'refs/heads/feature/HS-1-auth',
      repository: { full_name: 'campusflow/hacksprint' },
      commits: [
        {
          id: 'abc123sha',
          message: 'feat: implement HS-1 auth',
          author: { name: 'Dev', email: 'dev@campusflow.test', username: 'devuser' },
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const deliveryId = `del-${crypto.randomUUID()}`;
    const first = await request(app)
      .post('/api/v1/github/webhooks')
      .set('X-GitHub-Delivery', deliveryId)
      .set('X-GitHub-Event', 'push')
      .send(payload);

    expect(first.status).toBe(200);
    expect(first.body.data.processed).toBe(true);

    const second = await request(app)
      .post('/api/v1/github/webhooks')
      .set('X-GitHub-Delivery', deliveryId)
      .set('X-GitHub-Event', 'push')
      .send(payload);

    expect(second.status).toBe(200);
    expect(second.body.data.duplicate).toBe(true);
  });
});
