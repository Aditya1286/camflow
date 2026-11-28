import { useState } from 'react';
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
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Badge, Button, Card, EmptyState, Input } from '../../components/ui/Primitives';
import type { Team, TeamInvitation, User } from '../../types';

export function TeamsPage() {
  const user = useAuthStore((s) => s.user);
  const [searchSkill, setSearchSkill] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [reqRoles, setReqRoles] = useState(
    'Frontend Developer, Backend Developer, DevOps Engineer',
  );
  const [reqStack, setReqStack] = useState('React, TypeScript, Node.js, MongoDB');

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
      (await api.get('/teams/discover', { params: { search: searchSkill || undefined } })).data
        .data,
  });

  const activeTeamId = selectedTeamId || teams[0]?._id || '';

  const { data: recommendationsData } = useQuery({
    queryKey: ['teams-recommendations', activeTeamId],
    queryFn: async () =>
      (await api.get('/teams/recommendations', { params: { teamId: activeTeamId } })).data.data,
    enabled: Boolean(activeTeamId),
  });

  const respondInviteMutation = useMutation({
    mutationFn: async ({
      invitationId,
      action,
    }: {
      invitationId: string;
      action: 'accept' | 'reject';
    }) => {
      await api.post(`/teams/invitations/${invitationId}/respond`, { action });
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.action === 'accept' ? 'Joined team successfully!' : 'Invitation declined',
      );
      void queryClient.invalidateQueries({ queryKey: ['team-invitations'] });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const inviteStudentMutation = useMutation({
    mutationFn: async ({ teamId, inviteeId }: { teamId: string; inviteeId: string }) => {
      await api.post(`/teams/${teamId}/invite`, {
        inviteeId,
        role: 'Developer',
        message: `Invited by ${user?.name} to collaborate on the team.`,
      });
    },
    onSuccess: () => {
      toast.success('Invitation sent to student!');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not send invitation';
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
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Only mentors or leaders can assign Team Lead';
      toast.error(msg);
    },
  });

  const createTeamMutation = useMutation({
    mutationFn: async () => {
      await api.post('/teams', {
        name: teamName,
        description: teamDesc,
        requiredRoles: reqRoles
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredTechStack: reqStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
    },
    onSuccess: () => {
      toast.success('Team created');
      setShowCreate(false);
      setTeamName('');
      setTeamDesc('');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const joinMutation = useMutation({
    mutationFn: async (teamId: string) => {
      await api.post(`/teams/${teamId}/join`);
    },
    onSuccess: () => {
      toast.success('Joined team!');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not join team';
      toast.error(msg);
    },
  });

  const canManageTeamLead = (team: Team) =>
    user?.role === 'mentor' ||
    user?.role === 'admin' ||
    team.leaderId?._id === user?.id ||
    team.leaderId?.id === user?.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Teams & Smart Formation</h1>
          <p className="text-sm text-[#8E8E8E]">
            Accept or cancel invites, assign Team Leads, and inspect student profiles.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Create Team
        </Button>
      </div>

      {/* Pending Invitations for Student */}
      {invitations.length > 0 && (
        <Card className="border-[#E63946]/60 bg-[#242424] space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#E63946]" />
            <h2 className="text-sm font-bold text-white">
              Pending Team Invitations ({invitations.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {invitations.map((inv) => (
              <div
                key={inv._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#1E1E1E] p-3.5 border border-[#363636]"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {inv.teamId?.name}{' '}
                    <Badge tone="silver" className="ml-1">
                      Role: {inv.role}
                    </Badge>
                  </p>
                  <p className="mt-0.5 text-xs text-[#8E8E8E]">
                    Invited by {inv.inviterId?.name} ({inv.inviterId?.role?.replace('_', ' ')})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      respondInviteMutation.mutate({
                        invitationId: inv._id,
                        action: 'accept',
                      })
                    }
                  >
                    <Check className="h-3.5 w-3.5" /> Accept Invite
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      respondInviteMutation.mutate({
                        invitationId: inv._id,
                        action: 'reject',
                      })
                    }
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Teams List with Members & Mentor Team-Lead Assignment */}
      <div className="grid gap-4 md:grid-cols-2">
        {teams.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No teams yet"
              description="Create a team to recruit developers, designers, and testers."
            />
          </div>
        ) : (
          teams.map((t) => (
            <Card
              key={t._id}
              className={`space-y-4 transition-colors ${
                activeTeamId === t._id ? 'border-[#E63946]' : ''
              }`}
            >
              <div
                onClick={() => setSelectedTeamId(t._id)}
                className="flex items-center justify-between cursor-pointer"
              >
                <div>
                  <h3 className="text-base font-semibold text-white">{t.name}</h3>
                  <p className="text-xs text-[#8E8E8E]">{t.description}</p>
                </div>
                <Badge tone="silver">
                  {t.members.length}/{t.maxSize}
                </Badge>
              </div>

              {/* Members list — clickable to inspect Student Profile + Mentor Assign Lead */}
              <div className="space-y-2 border-t border-[#363636] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E8E]">
                  Members (click name to view full profile)
                </p>
                {t.members.map((m) => {
                  const memberId = m.userId?._id || m.userId?.id || '';
                  const isLead =
                    t.leaderId?._id === memberId || t.leaderId?.id === memberId;
                  return (
                    <div
                      key={memberId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1E1E1E] px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          to={`/profile/${memberId}`}
                          className="truncate text-xs font-semibold text-white hover:text-[#E63946] hover:underline"
                        >
                          {m.userId?.name || 'Member'}
                        </Link>
                        {isLead ? (
                          <Badge tone="red">
                            <Crown className="h-3 w-3" /> Team Lead
                          </Badge>
                        ) : (
                          <Badge tone="silver">{m.role}</Badge>
                        )}
                      </div>
                      {canManageTeamLead(t) && !isLead && memberId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            assignLeadMutation.mutate({
                              teamId: t._id,
                              userId: memberId,
                            })
                          }
                        >
                          <Crown className="h-3 w-3 text-[#E63946]" /> Make Lead
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => joinMutation.mutate(t._id)}
              >
                <UserPlus className="h-3.5 w-3.5" /> Join Team
              </Button>
            </Card>
          ))
        )}
      </div>

      {/* Skill-Gap Recommendations */}
      {recommendationsData && (
        <Card className="space-y-4 border-[#E63946]/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#E63946]" />
              <div>
                <h2 className="text-base font-semibold text-white">
                  Skill-Gap Teammate Recommendations
                </h2>
                <p className="text-xs text-[#8E8E8E]">
                  Rule-based compatibility score based on missing team roles & stack.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(recommendationsData.missingRoles ?? []).map((r: string) => (
                <Badge key={r} tone="red">
                  Missing: {r}
                </Badge>
              ))}
            </div>
          </div>

          {(recommendationsData.recommendations ?? []).length === 0 ? (
            <p className="text-xs text-[#8E8E8E]">
              No matching public candidates found for the current skill gaps.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommendationsData.recommendations.map(
                (rec: { user: User; matchScore: number }) => {
                  const uid = rec.user._id || rec.user.id;
                  return (
                    <div
                      key={uid}
                      className="rounded-lg bg-[#1E1E1E] p-3.5 border border-[#363636] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/profile/${uid}`}
                          className="text-sm font-semibold text-white hover:text-[#E63946] hover:underline"
                        >
                          {rec.user.name}
                        </Link>
                        <Badge tone="green">{rec.matchScore}% Match</Badge>
                      </div>
                      <p className="text-xs text-[#8E8E8E]">
                        Roles: {rec.user.preferredRoles.join(', ') || 'Generalist'}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {rec.user.skills.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="rounded bg-[#2A2A2A] px-1.5 py-0.5 text-[10px] text-[#C0C0C0]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          )}
        </Card>
      )}

      {/* Discover Students (Clickable Profiles + Mentor Invite Button) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            Discover Students (Click profile to inspect stats)
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#757575]" />
            <input
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              placeholder="Filter by skill, role, name..."
              className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] pl-9 pr-3 py-1.5 text-sm text-[#E5E5E5]"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {discoveredUsers.map((u) => {
            const uid = u._id || u.id;
            return (
              <div
                key={uid}
                className="rounded-lg bg-[#1E1E1E] p-3.5 border border-[#363636] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/profile/${uid}`}
                      className="text-sm font-semibold text-white hover:text-[#E63946] hover:underline"
                    >
                      {u.name}
                    </Link>
                    <Badge tone="silver">CGPA {u.cgpa?.toFixed(1) ?? '8.5'}</Badge>
                  </div>
                  <p className="text-xs text-[#8E8E8E]">
                    {u.university || u.college || 'Student'} · Sem {u.semester ?? 6}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {u.skills.slice(0, 5).map((s) => (
                      <span
                        key={s}
                        className="rounded bg-[#2A2A2A] px-1.5 py-0.5 text-[10px] text-[#C0C0C0]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {activeTeamId && (
                  <div className="flex gap-2 pt-1">
                    <Link to={`/profile/${uid}`} className="flex-1">
                      <Button size="sm" variant="secondary" className="w-full">
                        View Profile
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      onClick={() =>
                        inviteStudentMutation.mutate({
                          teamId: activeTeamId,
                          inviteeId: uid,
                        })
                      }
                    >
                      <Send className="h-3 w-3" /> Invite
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Team</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="text-[#8E8E8E] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTeamMutation.mutate();
              }}
              className="space-y-3"
            >
              <Input
                label="Team Name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                required
              />
              <Input
                label="Description"
                value={teamDesc}
                onChange={(e) => setTeamDesc(e.target.value)}
              />
              <Input
                label="Required Roles (comma separated)"
                value={reqRoles}
                onChange={(e) => setReqRoles(e.target.value)}
              />
              <Input
                label="Preferred Tech Stack (comma separated)"
                value={reqStack}
                onChange={(e) => setReqStack(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={createTeamMutation.isPending}>
                  Create Team
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
