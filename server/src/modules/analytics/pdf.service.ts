import PDFDocument from 'pdfkit';
import { getProjectAnalytics } from './service.js';
import { MentorFeedbackModel } from '../capstone/feedback.model.js';
import { BlockerModel } from '../hackathon/blocker.model.js';

export async function generateProjectPdfReport(
  projectId: string,
  reportType: 'contributions' | 'progress' | 'submission',
): Promise<Buffer> {
  const analytics = await getProjectAnalytics(projectId);
  const [feedback, blockers] = await Promise.all([
    MentorFeedbackModel.find({ projectId }).populate('mentorId', 'name').lean(),
    BlockerModel.find({ projectId }).lean(),
  ]);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(20)
      .fillColor('#E63946')
      .text('CAMPUSFLOW', { continued: true })
      .fillColor('#2A2A2A')
      .text(`  |  ${reportType.toUpperCase()} REPORT`);

    doc
      .fontSize(10)
      .fillColor('#666666')
      .text(`Project: ${analytics.project.name} (${analytics.project.key})`)
      .text(`Type: ${analytics.project.type.toUpperCase()} | Generated: ${new Date().toISOString()}`)
      .text('Data Sources: CampusFlow Database + Verified GitHub Contributions')
      .moveDown();

    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#C0C0C0').moveDown();

    // Key Metrics
    doc.fontSize(13).fillColor('#2A2A2A').text('Project Summary Metrics').moveDown(0.4);
    doc
      .fontSize(10)
      .fillColor('#333333')
      .text(`• Task Completion Rate: ${analytics.metrics.taskCompletionRate}%`)
      .text(`• Milestone Completion Rate: ${analytics.metrics.milestoneCompletionRate}%`)
      .text(`• Overdue Tasks: ${analytics.metrics.overdueTaskPercentage}%`)
      .text(`• Verified GitHub Commits: ${analytics.metrics.totalCommits}`)
      .text(`• Pull Requests Merged: ${analytics.metrics.mergedPrs} / ${analytics.metrics.totalPrs}`)
      .moveDown();

    if (analytics.metrics.demoReadinessPct !== null) {
      doc.text(`• Hackathon Demo Readiness: ${analytics.metrics.demoReadinessPct}%`).moveDown();
    }
    if (analytics.metrics.submissionReadinessPct !== null) {
      doc
        .text(`• Capstone Submission Readiness: ${analytics.metrics.submissionReadinessPct}%`)
        .moveDown();
    }

    // Contributions
    doc.fontSize(13).fillColor('#2A2A2A').text('GitHub Contribution Proof').moveDown(0.4);
    if (analytics.contributions.length === 0) {
      doc.fontSize(10).fillColor('#666666').text('No GitHub contributions synced yet.').moveDown();
    } else {
      for (const c of analytics.contributions) {
        const userObj = c.userId as unknown as { name?: string } | null;
        const label = userObj?.name ? `${userObj.name} (@${c.githubUsername})` : `@${c.githubUsername}`;
        doc
          .fontSize(10)
          .fillColor('#2A2A2A')
          .text(
            `${label}: ${c.commitsCount} commits, ${c.prsMerged} merged PRs, ${c.reviewsCount} reviews, ${c.issuesResolved} issues resolved`,
          );
      }
      doc.moveDown();
    }

    if (reportType === 'submission' && feedback.length > 0) {
      doc.fontSize(13).fillColor('#2A2A2A').text('Mentor Feedback').moveDown(0.4);
      for (const f of feedback) {
        const mentor = (f.mentorId as unknown as { name?: string })?.name ?? 'Mentor';
        doc.fontSize(10).fillColor('#333333').text(`[${mentor}] ${f.feedback}`);
      }
      doc.moveDown();
    }

    if (blockers.length > 0) {
      doc.fontSize(13).fillColor('#2A2A2A').text('Logged Blockers').moveDown(0.4);
      for (const b of blockers) {
        doc
          .fontSize(10)
          .fillColor('#333333')
          .text(`[${b.severity.toUpperCase()} - ${b.status}] ${b.title}`);
      }
    }

    doc.end();
  });
}
