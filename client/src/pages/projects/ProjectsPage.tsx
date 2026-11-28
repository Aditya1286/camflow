import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Flame, FolderKanban, GraduationCap, Plus, X } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, EmptyState, Input } from '../../components/ui/Primitives';
import type { Project } from '../../types';

export function ProjectsPage() {
  const [showWizard, setShowWizard] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'hackathon' | 'capstone'>('all');
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'hackathon' | 'capstone'>('hackathon');
  const [techStack, setTechStack] = useState('React, TypeScript, Node.js, MongoDB');
  const [deadlineDays, setDeadlineDays] = useState(2);
  const [durationHours, setDurationHours] = useState<24 | 36 | 48>(36);

  const queryClient = useQueryClient();

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects', typeFilter],
    queryFn: async () => {
      const params = typeFilter === 'all' ? {} : { type: typeFilter };
      const res = await api.get('/projects', { params });
      return res.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const startDate = new Date();
      const deadline = new Date(startDate.getTime() + deadlineDays * 24 * 60 * 60 * 1000);
      const res = await api.post('/projects', {
        name,
        key: key || undefined,
        description,
        type,
        techStack: techStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        startDate: startDate.toISOString(),
        deadline: deadline.toISOString(),
        hackathonDurationHours: type === 'hackathon' ? durationHours : undefined,
      });
      return res.data.data;
    },
    onSuccess: () => {
      toast.success('Project created!');
      setShowWizard(false);
      setName('');
      setKey('');
      setDescription('');
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not create project';
      toast.error(msg);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Projects</h1>
          <p className="text-sm text-[#8E8E8E]">
            Manage Hackathon sprints and Academic Capstone defense workspaces.
          </p>
        </div>
        <Button onClick={() => setShowWizard(true)}>
          <Plus className="h-4 w-4" /> Create Project
        </Button>
      </div>

      <div className="flex gap-2">
        {(['all', 'hackathon', 'capstone'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setTypeFilter(tab)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors ${
              typeFilter === tab
                ? 'bg-[#E63946] text-white'
                : 'bg-[#2A2A2A] text-[#C0C0C0] hover:bg-[#363636]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-[#2A2A2A] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects yet"
          description="Launch a Hackathon or Capstone project to start tracking tasks, GitHub proof, and risks."
          action={<Button onClick={() => setShowWizard(true)}>Create First Project</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`}>
              <Card className="h-full hover:border-[#E63946]/60 transition-colors flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#E63946]">
                      {p.key}
                    </span>
                    <Badge tone={p.type === 'hackathon' ? 'red' : 'blue'}>
                      {p.type === 'hackathon' ? (
                        <Flame className="h-3 w-3" />
                      ) : (
                        <GraduationCap className="h-3 w-3" />
                      )}
                      {p.type}
                    </Badge>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-white">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#8E8E8E]">
                    {p.description || 'No description provided.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {p.techStack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded bg-[#1E1E1E] px-2 py-0.5 text-[11px] text-[#C0C0C0]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#363636] pt-2.5 text-[11px] text-[#8E8E8E]">
                    <span className="capitalize">{p.mode}</span>
                    <span>Due {new Date(p.deadline).toLocaleDateString()}</span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Project Creation Wizard Modal */}
      {showWizard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-lg space-y-4 border-[#4A4A4A]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New Project</h2>
              <button
                onClick={() => setShowWizard(false)}
                className="text-[#8E8E8E] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setType('hackathon')}
                  className={`rounded-lg border p-3 text-left cursor-pointer ${
                    type === 'hackathon'
                      ? 'border-[#E63946] bg-[#E63946]/10 text-white'
                      : 'border-[#3E3E3E] bg-[#1E1E1E] text-[#A0A0A0]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Flame className="h-4 w-4 text-[#E63946]" /> Hackathon
                  </div>
                  <p className="mt-1 text-[11px] text-[#8E8E8E]">
                    24/36/48h timer, sprint milestones & blockers
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setType('capstone')}
                  className={`rounded-lg border p-3 text-left cursor-pointer ${
                    type === 'capstone'
                      ? 'border-[#E63946] bg-[#E63946]/10 text-white'
                      : 'border-[#3E3E3E] bg-[#1E1E1E] text-[#A0A0A0]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <GraduationCap className="h-4 w-4 text-sky-400" /> Capstone
                  </div>
                  <p className="mt-1 text-[11px] text-[#8E8E8E]">
                    10-phase academic workflow & mentor review
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Input
                    label="Project Name"
                    placeholder="PulseGrid Campus"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <Input
                  label="Key (optional)"
                  placeholder="PG"
                  maxLength={8}
                  value={key}
                  onChange={(e) => setKey(e.target.value.toUpperCase())}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#C0C0C0]">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you building and shipping?"
                  className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3.5 py-2 text-sm text-[#E5E5E5] focus:border-[#E63946] focus:outline-none"
                />
              </div>

              <Input
                label="Tech Stack (comma separated)"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Deadline (days from now)"
                  type="number"
                  min={1}
                  max={365}
                  value={deadlineDays}
                  onChange={(e) => setDeadlineDays(Number(e.target.value))}
                />
                {type === 'hackathon' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#C0C0C0]">
                      Sprint Duration
                    </label>
                    <select
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value) as 24 | 36 | 48)}
                      className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3 py-2 text-sm text-[#E5E5E5]"
                    >
                      <option value={24}>24 Hours</option>
                      <option value={36}>36 Hours</option>
                      <option value={48}>48 Hours</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowWizard(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={createMutation.isPending}>
                  Launch Project
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
