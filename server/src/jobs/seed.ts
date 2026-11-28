import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { UserModel } from '../modules/users/model.js';
import { ProjectModel } from '../modules/projects/model.js';
import { TeamModel } from '../modules/teams/model.js';
import { TeamInvitationModel } from '../modules/teams/invitation.model.js';
import { TaskModel } from '../modules/tasks/model.js';
import { BlockerModel } from '../modules/hackathon/blocker.model.js';
import * as projectsService from '../modules/projects/service.js';

async function runSeed() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production');
  }

  await connectDatabase();

  // Clear existing dev collections
  await Promise.all([
    UserModel.deleteMany({}),
    ProjectModel.deleteMany({}),
    TeamModel.deleteMany({}),
    TeamInvitationModel.deleteMany({}),
    TaskModel.deleteMany({}),
    BlockerModel.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('CampusFlow123!', 10);

  const [aditya, yogesh, harshit, mentor, admin] = await UserModel.insertMany([
    {
      name: 'Aditya Aishwarya',
      username: 'adityaa',
      email: 'aditya@campusflow.dev',
      passwordHash,
      role: 'team_leader',
      speciality: 'Full-Stack MERN & Distributed Systems',
      college: 'Lovely Professional University',
      university: 'Lovely Professional University',
      cgpa: 8.95,
      semester: 7,
      location: 'India',
      githubUrl: 'https://github.com/torvalds',
      leetcodeUrl: 'https://leetcode.com/u/neal_wu',
      linkedinUrl: 'https://linkedin.com/in/aditya',
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'MongoDB'],
      preferredLanguages: ['TypeScript', 'JavaScript', 'C++'],
      preferredRoles: ['Frontend Lead', 'Full-Stack Developer'],
      experienceLevel: 'advanced',
      certifications: [
        {
          title: 'AWS Certified Cloud Practitioner',
          issuer: 'Amazon Web Services',
          issueDate: '2026',
          credentialUrl: 'https://aws.amazon.com/certification/',
        },
        {
          title: 'Meta Front-End Developer',
          issuer: 'Coursera',
          issueDate: '2025',
        },
      ],
      isEmailVerified: true,
    },
    {
      name: 'Yogesh Verma',
      username: 'yogeshv',
      email: 'yogesh@campusflow.dev',
      passwordHash,
      role: 'student',
      speciality: 'Backend & Cloud Infrastructure',
      college: 'Lovely Professional University',
      university: 'Lovely Professional University',
      cgpa: 8.6,
      semester: 7,
      location: 'India',
      skills: ['Node.js', 'Express', 'MongoDB', 'Docker'],
      preferredLanguages: ['TypeScript', 'Python'],
      preferredRoles: ['Backend Developer', 'DevOps Engineer'],
      experienceLevel: 'intermediate',
      certifications: [
        {
          title: 'Docker & Kubernetes Fundamentals',
          issuer: 'Linux Foundation',
          issueDate: '2026',
        },
      ],
      isEmailVerified: true,
    },
    {
      name: 'Harshit Patel',
      username: 'harshitp',
      email: 'harshit@campusflow.dev',
      passwordHash,
      role: 'student',
      speciality: 'UI/UX Engineering & QA Automation',
      college: 'Lovely Professional University',
      university: 'Lovely Professional University',
      cgpa: 8.75,
      semester: 6,
      location: 'India',
      skills: ['Figma', 'React', 'Vitest', 'QA Testing'],
      preferredLanguages: ['TypeScript', 'SQL'],
      preferredRoles: ['UI/UX Designer', 'QA Tester'],
      experienceLevel: 'intermediate',
      isEmailVerified: true,
    },
    {
      name: 'Dr. Meera Nair',
      username: 'meeranair',
      email: 'mentor@campusflow.dev',
      passwordHash,
      role: 'mentor',
      designation: 'Associate Professor & Capstone Mentor',
      domain: 'Distributed Systems, Cloud Architecture & AI',
      experienceYears: 11,
      workingAt: 'Lovely Professional University',
      university: 'Lovely Professional University',
      location: 'India',
      bio: 'Guiding undergraduate capstone teams and hackathon squads on scalable architecture, testing, and production readiness.',
      skills: ['System Architecture', 'Distributed Systems', 'Academic Review'],
      preferredLanguages: ['Python', 'Java'],
      preferredRoles: ['Mentor'],
      experienceLevel: 'advanced',
      isEmailVerified: true,
    },
    {
      name: 'Campus Admin',
      email: 'admin@campusflow.dev',
      passwordHash,
      role: 'admin',
      college: 'IIT Delhi',
      skills: ['Platform Administration'],
      isEmailVerified: true,
    },
  ]);

  const now = new Date();
  const in36Hours = new Date(now.getTime() + 36 * 60 * 60 * 1000);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const hackProject = await projectsService.createProject(aditya._id.toString(), {
    name: 'PulseGrid Smart Campus',
    key: 'PG',
    description: '36-hour hackathon build for real-time campus energy and lab occupancy tracking.',
    type: 'hackathon',
    category: 'IoT & Web',
    mode: 'onsite',
    techStack: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Socket.IO'],
    startDate: now,
    deadline: in36Hours,
    visibility: 'team',
    objectives: ['Live telemetry dashboard', 'Alert engine', 'Deploy demo'],
    memberIds: [yogesh._id.toString(), harshit._id.toString()],
    hackathonDurationHours: 36,
  });

  const capstoneProject = await projectsService.createProject(aditya._id.toString(), {
    name: 'Distributed Code Grader',
    key: 'DCG',
    description: 'Senior Capstone: Sandboxed multi-language automated grading engine for university labs.',
    type: 'capstone',
    category: 'Developer Tools',
    mode: 'hybrid',
    techStack: ['TypeScript', 'Docker', 'MongoDB', 'React', 'Redis'],
    startDate: now,
    deadline: in30Days,
    visibility: 'team',
    objectives: ['Sandboxed runner', 'Plagiarism check', 'Mentor evaluation portal'],
    memberIds: [yogesh._id.toString(), harshit._id.toString(), mentor._id.toString()],
  });

  await projectsService.addOrUpdateProjectMember(
    capstoneProject._id.toString(),
    aditya._id.toString(),
    mentor._id.toString(),
    'mentor',
  );

  await TaskModel.insertMany([
    {
      projectId: hackProject._id,
      taskKey: 'PG-1',
      title: 'Implement JWT & GitHub OAuth flow',
      description: 'Secure authentication and repository linking.',
      assignees: [yogesh._id],
      reporterId: aditya._id,
      priority: 'high',
      status: 'done',
      estimatedHours: 4,
      actualHours: 3.5,
      labels: ['auth', 'backend'],
    },
    {
      projectId: hackProject._id,
      taskKey: 'PG-2',
      title: 'Build live telemetry Kanban & dashboard',
      description: 'Charcoal & Signal Red dashboard with Recharts.',
      assignees: [aditya._id],
      reporterId: aditya._id,
      priority: 'urgent',
      status: 'in_progress',
      dueDate: in36Hours,
      estimatedHours: 5,
      labels: ['frontend', 'ui'],
    },
    {
      projectId: hackProject._id,
      taskKey: 'PG-3',
      title: 'End-to-end API smoke tests',
      description: 'Verify all endpoints before final pitch.',
      assignees: [harshit._id],
      reporterId: aditya._id,
      priority: 'medium',
      status: 'todo',
      dueDate: new Date(now.getTime() - 2 * 60 * 60 * 1000), // intentionally overdue for Risk Radar demo
      estimatedHours: 3,
      labels: ['testing'],
    },
    {
      projectId: capstoneProject._id,
      taskKey: 'DCG-1',
      title: 'System Architecture Diagram & ERD',
      description: 'Document container isolation and queue worker design.',
      assignees: [aditya._id, yogesh._id],
      reporterId: aditya._id,
      priority: 'high',
      status: 'in_review',
      dueDate: in30Days,
      estimatedHours: 6,
      labels: ['architecture', 'docs'],
    },
  ]);

  await ProjectModel.findByIdAndUpdate(hackProject._id, { taskSequence: 3 });
  await ProjectModel.findByIdAndUpdate(capstoneProject._id, { taskSequence: 1 });

  const team = await TeamModel.create({
    name: 'NightOwl Builders',
    description: 'Hackathon & Capstone squad building developer tools and full-stack SaaS.',
    leaderId: aditya._id,
    projectInterests: ['Developer Tools', 'AI/ML', 'FinTech'],
    preferredTechStack: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Docker'],
    requiredRoles: ['Frontend Lead', 'Backend Developer', 'DevOps Engineer', 'QA Tester'],
    maxSize: 5,
    visibility: 'public',
    members: [
      { userId: aditya._id, role: 'Team Lead' },
      { userId: yogesh._id, role: 'Backend Developer' },
    ],
  });

  // Mentor sends a pending hackathon team invitation to Harshit so student Accept/Cancel is testable immediately
  await TeamInvitationModel.create({
    teamId: team._id,
    inviterId: mentor._id,
    inviteeId: harshit._id,
    role: 'UI/UX & QA Lead',
    status: 'pending',
    message: 'Dr. Meera Nair invited you to join NightOwl Builders for the 36h Hackathon.',
  });

  console.log('Seed completed! Demo login: aditya@campusflow.dev / CampusFlow123!');
  await disconnectDatabase();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
