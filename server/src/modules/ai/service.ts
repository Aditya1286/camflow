import axios from 'axios';
import { env } from '../../config/env.js';
import { ProjectModel } from '../projects/model.js';
import { ProjectMemberModel } from '../projects/member.model.js';
import { TaskModel } from '../tasks/model.js';
import { analyzeProjectRisks } from '../risk-radar/service.js';

export async function generateCopilotResponse(params: {
  userId: string;
  prompt: string;
  projectId?: string;
}) {
  const memberships = await ProjectMemberModel.find({ userId: params.userId }).lean();
  const projectIds = memberships.map((m) => m.projectId);

  const [projects, myTasks] = await Promise.all([
    ProjectModel.find({ _id: { $in: projectIds } }).lean(),
    TaskModel.find({ assignees: params.userId }).lean(),
  ]);

  const now = new Date();
  const overdueTasks = myTasks.filter(
    (t) => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < now,
  );
  const blockedTasks = myTasks.filter((t) => t.status === 'blocked');

  let riskSummary: Awaited<ReturnType<typeof analyzeProjectRisks>> | null = null;
  const targetProjectId = params.projectId || projects[0]?._id?.toString();
  if (targetProjectId) {
    riskSummary = await analyzeProjectRisks(targetProjectId).catch(() => null);
  }

  const contextSnapshot = {
    totalProjects: projects.length,
    activeProjects: projects.map((p) => `${p.name} (${p.key}, ${p.type})`),
    myTotalTasks: myTasks.length,
    overdueCount: overdueTasks.length,
    blockedCount: blockedTasks.length,
    riskHealthScore: riskSummary?.healthScore ?? null,
    topRisks: riskSummary?.factors.map((f) => `${f.title}: ${f.recommendation}`) ?? [],
  };

  // If GEMINI_API_KEY is configured, use live Gemini REST API
  if (env.GEMINI_API_KEY) {
    try {
      const geminiRes = await axios.post<{
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      }>(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are CampusFlow AI Copilot for college hackathon & capstone teams. Be concise, actionable, and grounded ONLY in this live project context:\n${JSON.stringify(contextSnapshot)}\n\nUser question: ${params.prompt}`,
                },
              ],
            },
          ],
        },
        { timeout: 15000 },
      );

      const answer =
        geminiRes.data.candidates?.[0]?.content?.parts?.[0]?.text ||
        'Unable to generate response.';
      return {
        engine: 'gemini' as const,
        answer,
        contextSnapshot,
      };
    } catch {
      // Fall through cleanly to local rule-based assistant on API error
    }
  }

  // Deterministic rule-based CampusFlow Copilot (transparent, zero fake AI claims)
  const q = params.prompt.toLowerCase();
  const lines: string[] = [];

  if (q.includes('risk') || q.includes('overdue') || q.includes('blocker')) {
    lines.push(
      `You currently have **${overdueTasks.length} overdue task(s)** and **${blockedTasks.length} blocked task(s)** across ${projects.length} project(s).`,
    );
    if (riskSummary) {
      lines.push(
        `Project Health Score: **${riskSummary.healthScore}/100** (${riskSummary.overallRisk.toUpperCase()} risk).`,
      );
      if (riskSummary.factors.length > 0) {
        lines.push('Recommended actions:');
        riskSummary.factors.slice(0, 3).forEach((f) => {
          lines.push(`• **${f.title}**: ${f.recommendation}`);
        });
      }
    }
  } else if (q.includes('sprint') || q.includes('hackathon') || q.includes('priorit')) {
    const urgent = myTasks.filter((t) => t.status !== 'done' && t.priority === 'urgent');
    lines.push(
      `Sprint Focus: You have **${myTasks.filter((t) => t.status !== 'done').length} pending tasks** (${urgent.length} urgent).`,
    );
    lines.push(
      '1. Clear any **Blocked** or **Urgent** tasks first.\n2. Verify your GitHub PRs are linked to task keys (e.g., `CF-12`) for contribution proof.\n3. Run the Demo Readiness checklist before final pitch.',
    );
  } else {
    lines.push(
      `Workspace Snapshot: **${projects.length} project(s)** (${contextSnapshot.activeProjects.join(', ') || 'none yet'}), **${myTasks.length} assigned tasks**, and **${overdueTasks.length} overdue**.`,
    );
    if (riskSummary?.factors.length) {
      lines.push(`Top Risk: **${riskSummary.factors[0].title}** — ${riskSummary.factors[0].recommendation}`);
    } else {
      lines.push('No critical risks detected right now. Keep shipping!');
    }
  }

  return {
    engine: 'rule_engine' as const,
    answer: lines.join('\n\n'),
    contextSnapshot,
  };
}
