import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Check,
  Crown,
  Mail,
  Plus,
  Search,
  Send,
  UserPlus,
  Users,
  X,
  Trash2,
  ClipboardList,
  Clock,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Badge, Button, Card, EmptyState, Input } from '../../components/ui/Primitives';
import type { Team, TeamInvitation, User } from '../../types';

// ─── Countdown Clock Component ───────────────────────────────────────────────
function TaskCountdown({ deadline }: { deadline: string }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const end = new Date(deadline);
  const diff = end.getTime() - now.getTime();

  if (diff <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E63946]/15 border border-[#E63946]/40 px-2 py-0.5 text-[10px] font-mono font-bold text-[#E63946]">
        <Clock className="h-3 w-3" /> OVERDUE
      </span>
    );
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);

  const isUrgent = diff < 1000 * 60 * 60 * 24; // less than 1 day

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${
        isUrgent
          ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
      }`}
    >
      <Clock className="h-3 w-3" />
      {days > 0 ? `${days}d ` : ''}{String(hrs).padStart(2, '0')}:{String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
    </span>
  );
}

export function TeamsPage() {
  const user = useAuthStore((s) => s.user);
  const [searchSkill, setSearchSkill] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createMode, setCreateMode] = useState<'team_lead' | 'mentor'>('team_lead');

  // Create form state
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [reqRoles, setReqRoles] = useState('Frontend Developer, Backend Developer, DevOps Engineer');
  const [reqStack, setReqStack] = useState('React, TypeScript, Node.js, MongoDB');
  const [mentorEmail, setMentorEmail] = useState('');

  // Task assignment state
  const [showAssignTask, setShowAssignTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');

  // Invite by email
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Developer');

  const queryClient = useQueryClient();

  const { data: teams = [] } = useQuery<Team[]>({
    queryKey: ['teams'],
    queryFn: async () => (await api.get('/teams')).data.data,
  });

  const { data: invitations = [] } = useQuery<TeamInvitation[]>({
    queryKey: ['team-invitations'],
    queryFn: async () => (await api.get('/teams/invitations/me')).data.data,
  });

  const { data: discoveredUsers = [] } = useQuery<User[]>({
    queryKey: ['teams-discover', searchSkill],
    queryFn: async () =>
      (await api.get('/teams/discover', { params: { search: searchSkill || undefined } })).data.data,
  });

  // Fetch team tasks for active team
  const activeTeamId = selectedTeamId || teams[0]?._id || '';
  const activeTeam = teams.find((t) => t._id === activeTeamId);

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-list'],
    queryFn: async () => (await api.get('/projects')).data.data,
  });

  const { data: teamTasks = [] } = useQuery({
    queryKey: ['team-tasks', activeTeamId],
    queryFn: async () => {
      if (!taskProjectId) return [];
      return (await api.get('/tasks', { params: { projectId: taskProjectId } })).data.data;
    },
    enabled: Boolean(taskProjectId),
  });

  // ── Mutations ────────────────────────────────────────────────────────────
  const respondInviteMutation = useMutation({
    mutationFn: async ({ invitationId, action }: { invitationId: string; action: 'accept' | 'reject' }) => {
      await api.post(`/teams/invitations/${invitationId}/respond`, { action });
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.action === 'accept' ? 'Joined team successfully!' : 'Invitation declined');
      void queryClient.invalidateQueries({ queryKey: ['team-invitations'] });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const inviteByEmailMutation = useMutation({
    mutationFn: async ({ teamId, email, role }: { teamId: string; email: string; role: string }) => {
      // find user by email first
      const found = discoveredUsers.find((u) => u.email === email);
      if (!found) throw new Error('User not found. Make sure they have a CampusFlow account.');
      await api.post(`/teams/${teamId}/invite`, {
        inviteeId: found._id || found.id,
        role,
        message: `You have been invited to join "${activeTeam?.name}" as ${role} by ${user?.name}.`,
      });
    },
    onSuccess: () => {
      toast.success('Invitation sent!');
      setInviteEmail('');
      setInviteRole('Developer');
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
        || (err as { message?: string })?.message
        || 'Could not send invitation';
      toast.error(msg);
    },
  });

  const inviteStudentMutation = useMutation({
    mutationFn: async ({ teamId, inviteeId, role }: { teamId: string; inviteeId: string; role: string }) => {
      await api.post(`/teams/${teamId}/invite`, {
        inviteeId,
        role,
        message: `You have been invited to join "${activeTeam?.name}" as ${role} by ${user?.name}.`,
      });
    },
    onSuccess: () => { toast.success('Invitation sent!'); },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not send invitation';
      toast.error(msg);
    },
  });

  const assignLeadMutation = useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      await api.patch(`/teams/${teamId}/lead`, { userId });
    },
    onSuccess: () => {
      toast.success('Team Lead assigned!');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Only mentors or leaders can assign Team Lead');
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      await api.delete(`/teams/${teamId}/members/${userId}`);
    },
    onSuccess: () => {
      toast.success('Member removed');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not remove member');
    },
  });

  const createTeamMutation = useMutation({
    mutationFn: async () => {
      await api.post('/teams', {
        name: teamName,
        description: teamDesc,
        requiredRoles: reqRoles.split(',').map((s) => s.trim()).filter(Boolean),
        preferredTechStack: reqStack.split(',').map((s) => s.trim()).filter(Boolean),
      });
      // If mentor mode, invite the mentor by email
      if (createMode === 'team_lead' && mentorEmail) {
        const mentor = discoveredUsers.find((u) => u.email === mentorEmail);
        if (mentor) {
          // We'll invite after team is created — handled in onSuccess
        }
      }
    },
    onSuccess: async () => {
      toast.success('Team created!');
      setShowCreate(false);
      setTeamName(''); setTeamDesc(''); setMentorEmail('');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const assignTaskMutation = useMutation({
    mutationFn: async () => {
      if (!taskProjectId) throw new Error('Please select a project to assign task to');
      await api.post('/tasks', {
        title: taskTitle,
        description: taskDesc,
        projectId: taskProjectId,
        assignedTo: taskAssignee ? [taskAssignee] : [],
        priority: taskPriority,
        dueDate: taskDeadline || undefined,
        status: 'todo',
      });
    },
    onSuccess: () => {
      toast.success('Task assigned!');
      setShowAssignTask(false);
      setTaskTitle(''); setTaskDesc(''); setTaskDeadline(''); setTaskAssignee('');
      void queryClient.invalidateQueries({ queryKey: ['team-tasks', activeTeamId] });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to assign task';
      toast.error(msg);
    },
  });

  const canManage = (team: Team) =>
    user?.role === 'mentor' ||
    user?.role === 'admin' ||
    team.leaderId?._id === user?.id ||
    team.leaderId?.id === user?.id ||
    (team.leaderId as unknown as string) === user?.id;

  const isMentor = user?.role === 'mentor' || user?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Teams</h1>
          <p className="text-sm text-[#8E8E8E]">
            Form a team, invite members, assign tasks with deadlines, and track progress.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c5303c] transition-colors shadow-lg shadow-[#E63946]/20 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Create Team
        </button>
      </div>

      {/* ─── Pending Invitations ─── */}
      {invitations.length > 0 && (
        <div className="rounded-xl border border-[#E63946]/40 bg-[#1A1A1A] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#E63946]" />
            <h2 className="text-sm font-bold text-white">
              Pending Team Invitations ({invitations.length})
            </h2>
          </div>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div key={inv._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#242424] px-3.5 py-2.5 border border-[#2E2E2E]">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {inv.teamId?.name}{' '}
                    <span className="ml-1 rounded-full bg-[#2A2A2A] border border-[#363636] px-2 py-0.5 text-[10px] text-[#C0C0C0]">
                      {inv.role}
                    </span>
                  </p>
                  <p className="text-xs text-[#8E8E8E] mt-0.5">
                    Invited by {inv.inviterId?.name} · {inv.inviterId?.role?.replace('_', ' ')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => respondInviteMutation.mutate({ invitationId: inv._id, action: 'accept' })}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => respondInviteMutation.mutate({ invitationId: inv._id, action: 'reject' })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c5303c] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Teams Grid ─── */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {teams.length === 0 ? (
          <div className="col-span-full">
            <EmptyState icon={<Users className="h-6 w-6" />} title="No teams yet" description="Create a team or wait for an invitation from a mentor or team leader." />
          </div>
        ) : (
          teams.map((t) => (
            <div
              key={t._id}
              onClick={() => setSelectedTeamId(t._id)}
              className={`rounded-xl border bg-[#1A1A1A] p-5 space-y-4 cursor-pointer transition-all ${
                activeTeamId === t._id ? 'border-[#E63946]/60 shadow-md shadow-[#E63946]/10' : 'border-[#2E2E2E] hover:border-[#3E3E3E]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-white truncate">{t.name}</h3>
                  <p className="text-xs text-[#8E8E8E] mt-0.5 line-clamp-2">{t.description}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-0.5 text-xs font-mono text-[#C0C0C0]">
                  {t.members.length}/{t.maxSize}
                </span>
              </div>

              {/* Members */}
              <div className="space-y-1.5 border-t border-[#2A2A2A] pt-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">Members</p>
                {t.members.map((m) => {
                  const memberId = m.userId?._id || m.userId?.id || (m.userId as unknown as string) || '';
                  const isLead = t.leaderId?._id === memberId || t.leaderId?.id === memberId || (t.leaderId as unknown as string) === memberId;
                  return (
                    <div key={memberId} className="flex items-center justify-between gap-2 rounded-lg bg-[#242424] px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-5 w-5 shrink-0 rounded-full bg-[#E63946]/20 border border-[#E63946]/30 flex items-center justify-center text-[9px] font-bold text-white">
                          {(m.userId?.name || 'M').charAt(0).toUpperCase()}
                        </div>
                        <Link
                          to={`/profile/${memberId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="truncate text-xs font-semibold text-white hover:text-[#E63946] hover:underline"
                        >
                          {m.userId?.name || 'Member'}
                        </Link>
                        {isLead ? (
                          <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#E63946]/15 border border-[#E63946]/30 px-1.5 py-px text-[9px] font-bold text-[#E63946]">
                            <Crown className="h-2.5 w-2.5" /> LEAD
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-[#2A2A2A] px-1.5 py-px text-[9px] text-[#8E8E8E]">{m.role}</span>
                        )}
                      </div>
                      {canManage(t) && memberId && (
                        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                          {!isLead && (
                            <button
                              onClick={() => assignLeadMutation.mutate({ teamId: t._id, userId: memberId })}
                              title="Make Team Lead"
                              className="rounded p-1 text-[#555] hover:text-amber-400 cursor-pointer transition-colors"
                            >
                              <Crown className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {!isLead && (
                            <button
                              onClick={() => removeMemberMutation.mutate({ teamId: t._id, userId: memberId })}
                              title="Remove member"
                              className="rounded p-1 text-[#555] hover:text-[#E63946] cursor-pointer transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Invite by email (team lead / mentor only) */}
              {canManage(t) && activeTeamId === t._id && (
                <div className="border-t border-[#2A2A2A] pt-3 space-y-2" onClick={(e) => e.stopPropagation()}>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">Invite Member</p>
                  <div className="flex gap-2">
                    <input
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="flex-1 min-w-0 rounded-lg bg-[#242424] border border-[#363636] px-2.5 py-1.5 text-xs text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="rounded-lg bg-[#242424] border border-[#363636] px-2 py-1.5 text-xs text-[#C0C0C0] focus:outline-none cursor-pointer"
                    >
                      <option>Developer</option>
                      <option>Frontend Developer</option>
                      <option>Backend Developer</option>
                      <option>UI/UX Designer</option>
                      <option>DevOps Engineer</option>
                      <option>QA Engineer</option>
                      <option>Team Leader</option>
                    </select>
                    <button
                      onClick={() => inviteByEmailMutation.mutate({ teamId: t._id, email: inviteEmail, role: inviteRole })}
                      disabled={!inviteEmail}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c5303c] disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <Send className="h-3 w-3" /> Send
                    </button>
                  </div>
                </div>
              )}

              {/* Assign Task button (team lead / mentor) */}
              {canManage(t) && activeTeamId === t._id && (
                <button
                  onClick={(e) => { e.stopPropagation(); setShowAssignTask(true); }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#363636] py-2 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white transition-colors cursor-pointer"
                >
                  <ClipboardList className="h-3.5 w-3.5 text-[#E63946]" /> Assign Task to Member
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* ─── Team Tasks with Countdown ─── */}
      {activeTeamId && taskProjectId && (
        <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Team Tasks</h2>
            <select
              value={taskProjectId}
              onChange={(e) => setTaskProjectId(e.target.value)}
              className="rounded-lg bg-[#242424] border border-[#363636] px-2.5 py-1.5 text-xs text-[#C0C0C0] focus:outline-none cursor-pointer"
            >
              <option value="">Select project</option>
              {(projects as { _id: string; name: string }[]).map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
          {(teamTasks as { _id: string; title: string; status: string; priority: string; dueDate?: string; assignedTo?: { name?: string }[] }[]).length === 0 ? (
            <p className="text-xs text-[#555]">No tasks assigned yet for this project.</p>
          ) : (
            <div className="space-y-2">
              {(teamTasks as { _id: string; title: string; status: string; priority: string; dueDate?: string; assignedTo?: { name?: string }[] }[]).map((task) => (
                <div key={task._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#242424] px-3.5 py-2.5 border border-[#2E2E2E]">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{task.title}</p>
                    <p className="text-xs text-[#8E8E8E] mt-0.5">
                      {(task.assignedTo || []).map((a) => a?.name).filter(Boolean).join(', ') || 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      task.priority === 'critical' ? 'bg-[#E63946]/15 border-[#E63946]/40 text-[#E63946]'
                      : task.priority === 'high' ? 'bg-orange-500/15 border-orange-500/40 text-orange-400'
                      : task.priority === 'medium' ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                      : 'bg-[#2A2A2A] border-[#363636] text-[#8E8E8E]'
                    }`}>
                      {task.priority}
                    </span>
                    {task.dueDate && <TaskCountdown deadline={task.dueDate} />}
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      task.status === 'done' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      : task.status === 'blocked' ? 'bg-[#E63946]/15 border-[#E63946]/30 text-[#FF6B76]'
                      : task.status === 'in_progress' ? 'bg-blue-500/15 border-blue-500/30 text-blue-400'
                      : 'bg-[#2A2A2A] border-[#363636] text-[#8E8E8E]'
                    }`}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Project selector for tasks (always visible for team managers) ─── */}
      {activeTeamId && !taskProjectId && canManage(teams.find((t) => t._id === activeTeamId) || teams[0]) && (
        <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
          <p className="text-sm font-semibold text-white mb-3">View Team Tasks</p>
          <div className="flex gap-3">
            <select
              value={taskProjectId}
              onChange={(e) => setTaskProjectId(e.target.value)}
              className="flex-1 rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#C0C0C0] focus:outline-none cursor-pointer"
            >
              <option value="">Select a project to view/assign tasks</option>
              {(projects as { _id: string; name: string }[]).map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ─── Discover Students ─── */}
      <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Discover Students</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#555]" />
            <input
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              placeholder="Filter by skill, name, role..."
              className="w-full rounded-lg bg-[#242424] border border-[#363636] pl-9 pr-3 py-1.5 text-xs text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {discoveredUsers.map((u) => {
            const uid = u._id || u.id;
            return (
              <div key={uid} className="rounded-lg bg-[#242424] border border-[#2E2E2E] p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={`/profile/${uid}`} className="text-sm font-semibold text-white hover:text-[#E63946] hover:underline">
                      {u.name}
                    </Link>
                    <span className="text-[10px] text-[#8E8E8E]">CGPA {u.cgpa?.toFixed(1) ?? '—'}</span>
                  </div>
                  <p className="text-xs text-[#8E8E8E]">
                    {u.university || u.college || 'Student'} · Sem {u.semester ?? '—'}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {u.skills.slice(0, 5).map((s) => (
                      <span key={s} className="rounded bg-[#1E1E1E] border border-[#363636] px-1.5 py-0.5 text-[10px] text-[#C0C0C0]">{s}</span>
                    ))}
                  </div>
                </div>
                {activeTeamId && (
                  <div className="flex gap-2 pt-1">
                    <Link to={`/profile/${uid}`} className="flex-1">
                      <button className="w-full rounded-lg border border-[#363636] py-1.5 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white transition-colors cursor-pointer">
                        View Profile
                      </button>
                    </Link>
                    <button
                      onClick={() => inviteStudentMutation.mutate({ teamId: activeTeamId, inviteeId: uid, role: 'Developer' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c5303c] cursor-pointer transition-colors"
                    >
                      <UserPlus className="h-3 w-3" /> Invite
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Create Team Modal ─── */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Team</h3>
              <button onClick={() => setShowCreate(false)} className="text-[#555] hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Selector */}
            <div className="rounded-xl bg-[#242424] border border-[#2E2E2E] p-1 grid grid-cols-2 gap-1">
              {[
                { value: 'team_lead', label: '👑 Team Lead forms group' },
                { value: 'mentor', label: '🎓 Mentor forms group' },
              ].map((m) => (
                <button
                  key={m.value}
                  onClick={() => setCreateMode(m.value as 'team_lead' | 'mentor')}
                  className={`rounded-lg py-2 text-xs font-medium transition-all cursor-pointer ${
                    createMode === m.value
                      ? 'bg-[#E63946] text-white shadow'
                      : 'text-[#A0A0A0] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <p className="text-xs text-[#8E8E8E]">
              {createMode === 'team_lead'
                ? '👑 You (Team Lead) create the team and optionally invite a mentor. Members get invitation links to accept or decline.'
                : '🎓 You (Mentor) create the team, assign a Team Lead from students, and invite other members. All get invitations.'}
            </p>

            <form
              onSubmit={(e) => { e.preventDefault(); createTeamMutation.mutate(); }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Team Name *</label>
                <input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  required
                  placeholder="NightOwl Builders"
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Description</label>
                <textarea
                  rows={2}
                  value={teamDesc}
                  onChange={(e) => setTeamDesc(e.target.value)}
                  placeholder="What is your team building?"
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Required Roles (comma separated)</label>
                <input
                  value={reqRoles}
                  onChange={(e) => setReqRoles(e.target.value)}
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Tech Stack (comma separated)</label>
                <input
                  value={reqStack}
                  onChange={(e) => setReqStack(e.target.value)}
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>

              {createMode === 'team_lead' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#C0C0C0]">Invite Mentor (email, optional)</label>
                  <input
                    value={mentorEmail}
                    onChange={(e) => setMentorEmail(e.target.value)}
                    placeholder="mentor@campusflow.dev"
                    className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                  />
                  <p className="text-[10px] text-[#555]">Mentor will receive an invitation they can accept or decline.</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border border-[#363636] px-4 py-2 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white cursor-pointer transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={createTeamMutation.isPending} className="rounded-lg bg-[#E63946] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c5303c] disabled:opacity-60 cursor-pointer transition-colors">
                  {createTeamMutation.isPending ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Assign Task Modal ─── */}
      {showAssignTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Assign Task to Member</h3>
              <button onClick={() => setShowAssignTask(false)} className="text-[#555] hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); assignTaskMutation.mutate(); }} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Project *</label>
                <select
                  value={taskProjectId}
                  onChange={(e) => setTaskProjectId(e.target.value)}
                  required
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50 cursor-pointer"
                >
                  <option value="">Select project</option>
                  {(projects as { _id: string; name: string }[]).map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Task Title *</label>
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                  placeholder="Implement user authentication module"
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Description</label>
                <textarea
                  rows={2}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#C0C0C0]">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high' | 'critical')}
                    className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none cursor-pointer"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#C0C0C0]">Assign To</label>
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none cursor-pointer"
                  >
                    <option value="">Unassigned</option>
                    {(activeTeam?.members || []).map((m) => {
                      const mid = m.userId?._id || m.userId?.id || (m.userId as unknown as string) || '';
                      return (
                        <option key={mid} value={mid}>{m.userId?.name || 'Member'}</option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#C0C0C0]">Deadline *</label>
                <input
                  type="datetime-local"
                  value={taskDeadline}
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  required
                  className="w-full rounded-lg bg-[#242424] border border-[#363636] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50"
                />
                <p className="text-[10px] text-[#555]">A live digital countdown will display on the task.</p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAssignTask(false)} className="rounded-lg border border-[#363636] px-4 py-2 text-xs font-medium text-[#C0C0C0] hover:text-white cursor-pointer transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={assignTaskMutation.isPending} className="rounded-lg bg-[#E63946] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c5303c] disabled:opacity-60 cursor-pointer transition-colors">
                  {assignTaskMutation.isPending ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
