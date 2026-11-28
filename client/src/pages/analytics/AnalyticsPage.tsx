import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { api } from '../../services/api';
import { Button, Card, EmptyState } from '../../components/ui/Primitives';
import type { Project } from '../../types';

export function AnalyticsPage() {
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data.data,
  });

  const activeProjectId = selectedProjectId || projects[0]?._id || '';

  const { data: analytics } = useQuery({
    queryKey: ['project-analytics', activeProjectId],
    queryFn: async () => (await api.get(`/projects/${activeProjectId}/analytics`)).data.data,
    enabled: Boolean(activeProjectId),
  });

  const downloadPdf = async (type: 'progress' | 'contributions' | 'submission') => {
    const res = await api.get(`/projects/${activeProjectId}/reports/${type}`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusflow-${type}-report.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<Download className="h-6 w-6" />}
        title="No Analytics Available"
        description="Create a project to view task completion charts, GitHub commit velocity, and exportable PDF reports."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics & PDF Reports</h1>
          <p className="text-sm text-[#8E8E8E]">
            Real-time project velocity, workload metrics, and downloadable reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-lg bg-[#2A2A2A] border border-[#3E3E3E] px-3 py-1.5 text-sm text-[#E5E5E5]"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>
          <Button size="sm" variant="secondary" onClick={() => downloadPdf('progress')}>
            <Download className="h-3.5 w-3.5" /> Progress PDF
          </Button>
          <Button size="sm" variant="secondary" onClick={() => downloadPdf('contributions')}>
            <Download className="h-3.5 w-3.5" /> Contributions PDF
          </Button>
        </div>
      </div>

      {analytics && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <span className="text-xs text-[#8E8E8E]">Task Completion</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {analytics.metrics.taskCompletionRate}%
              </p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">Milestone Completion</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {analytics.metrics.milestoneCompletionRate}%
              </p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">Overdue Tasks</span>
              <p className="mt-1 text-2xl font-bold text-[#E63946]">
                {analytics.metrics.overdueTaskPercentage}%
              </p>
            </Card>
            <Card>
              <span className="text-xs text-[#8E8E8E]">GitHub Commits / PRs</span>
              <p className="mt-1 text-2xl font-bold text-white">
                {analytics.metrics.totalCommits} / {analytics.metrics.mergedPrs}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <h2 className="text-sm font-semibold text-white">Task Status Breakdown</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.statusBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#363636" />
                    <XAxis dataKey="status" stroke="#8E8E8E" fontSize={11} />
                    <YAxis stroke="#8E8E8E" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#242424',
                        border: '1px solid #3A3A3A',
                        color: '#E5E5E5',
                      }}
                    />
                    <Bar dataKey="count" fill="#E63946" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="text-sm font-semibold text-white">GitHub Commits Over Time</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.commitsTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#363636" />
                    <XAxis dataKey="date" stroke="#8E8E8E" fontSize={11} />
                    <YAxis stroke="#8E8E8E" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#242424',
                        border: '1px solid #3A3A3A',
                        color: '#E5E5E5',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="commits"
                      stroke="#C0C0C0"
                      strokeWidth={2}
                      dot={{ fill: '#E63946' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
