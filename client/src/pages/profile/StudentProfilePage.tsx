import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  Code2,
  Edit3,
  ExternalLink,
  Flame,
  GitCommitHorizontal,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Linkedin,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  Bookmark,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { SpotlightCard } from '../../components/ui/aceternity';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Sheet } from '../../components/ui/sheet';
import type { Certification, User } from '../../types';

export function StudentProfilePage() {
  const { userId } = useParams();
  const { user: currentUser, updateUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);

  const targetId = userId || currentUser?.id || '';
  const isOwnProfile = !userId || userId === currentUser?.id;

  const { data: profile, isLoading } = useQuery<User>({
    queryKey: ['user-profile', targetId],
    queryFn: async () => {
      const endpoint = isOwnProfile ? '/users/me' : `/users/${targetId}`;
      return (await api.get(endpoint)).data.data;
    },
    enabled: Boolean(targetId),
  });

  // Mentor Edit State
  const [mentorForm, setMentorForm] = useState({
    name: '',
    designation: '',
    domain: '',
    experienceYears: 0,
    workingAt: '',
    location: 'India',
    bio: '',
    linkedinUrl: '',
    githubUrl: '',
    skills: '',
  });

  // Student Edit State
  const [studentForm, setStudentForm] = useState({
    name: '',
    username: '',
    speciality: '',
    university: '',
    cgpa: 8.5,
    semester: 6,
    location: 'India',
    githubUrl: '',
    leetcodeUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    skills: '',
    certifications: [] as Certification[],
  });

  const [newCert, setNewCert] = useState<Certification>({
    title: '',
    issuer: '',
    issueDate: '',
    credentialUrl: '',
  });

  const openEdit = () => {
    if (!profile) return;
    if (profile.role === 'mentor') {
      setMentorForm({
        name: profile.name || '',
        designation: profile.designation || '',
        domain: profile.domain || '',
        experienceYears: profile.experienceYears ?? 0,
        workingAt: profile.workingAt || profile.university || '',
        location: profile.location || 'India',
        bio: profile.bio || '',
        linkedinUrl: profile.linkedinUrl || '',
        githubUrl: profile.githubUrl || '',
        skills: (profile.skills || []).join(', '),
      });
    } else {
      setStudentForm({
        name: profile.name || '',
        username: profile.username || '',
        speciality: profile.speciality || '',
        university: profile.university || profile.college || '',
        cgpa: profile.cgpa ?? 8.5,
        semester: profile.semester ?? 6,
        location: profile.location || 'India',
        githubUrl: profile.githubUrl || '',
        leetcodeUrl: profile.leetcodeUrl || '',
        linkedinUrl: profile.linkedinUrl || '',
        portfolioUrl: profile.portfolioUrl || '',
        skills: (profile.skills || []).join(', '),
        certifications: profile.certifications ?? [],
      });
    }
    setEditOpen(true);
  };

  const saveMentorMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch('/users/me', {
        name: mentorForm.name,
        designation: mentorForm.designation,
        domain: mentorForm.domain,
        experienceYears: Number(mentorForm.experienceYears),
        workingAt: mentorForm.workingAt,
        university: mentorForm.workingAt,
        location: mentorForm.location,
        bio: mentorForm.bio,
        linkedinUrl: mentorForm.linkedinUrl,
        githubUrl: mentorForm.githubUrl,
      });
      await api.patch('/users/me/skills', {
        skills: mentorForm.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      return res.data.data as User;
    },
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success('Mentor profile updated!');
      setEditOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['user-profile', targetId] });
    },
  });

  const saveStudentMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch('/users/me', {
        name: studentForm.name,
        username: studentForm.username,
        speciality: studentForm.speciality,
        university: studentForm.university,
        college: studentForm.university,
        cgpa: Number(studentForm.cgpa),
        semester: Number(studentForm.semester),
        location: studentForm.location,
        githubUrl: studentForm.githubUrl,
        leetcodeUrl: studentForm.leetcodeUrl,
        linkedinUrl: studentForm.linkedinUrl,
        portfolioUrl: studentForm.portfolioUrl,
        certifications: studentForm.certifications,
      });
      await api.patch('/users/me/skills', {
        skills: studentForm.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      return res.data.data as User;
    },
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success('Student profile saved!');
      setEditOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['user-profile', targetId] });
    },
  });

  const syncExternalMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/users/me/sync-profiles');
      return res.data.data as {
        user: User;
        syncReport: {
          github: { synced: boolean; username?: string; error?: string };
          leetcode: { synced: boolean; username?: string; error?: string };
        };
      };
    },
    onSuccess: ({ user, syncReport }) => {
      updateUser(user);
      void queryClient.invalidateQueries({ queryKey: ['user-profile', targetId] });
      const msgs: string[] = [];
      if (syncReport.github.synced) msgs.push(`GitHub (@${syncReport.github.username}) synced`);
      else if (syncReport.github.error) msgs.push(`GitHub: ${syncReport.github.error}`);
      if (syncReport.leetcode.synced)
        msgs.push(`LeetCode (@${syncReport.leetcode.username}) synced`);
      else if (syncReport.leetcode.error) msgs.push(`LeetCode: ${syncReport.leetcode.error}`);
      toast.success(msgs.join(' • ') || 'Sync finished');
    },
    onError: () => {
      toast.error('Failed to sync external profiles');
    },
  });

  if (isLoading || !profile) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 rounded-lg bg-[#2A2A2A]" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 h-[500px] rounded-xl bg-[#2A2A2A]" />
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-[#2A2A2A]" />)}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2].map((i) => <div key={i} className="h-48 rounded-xl bg-[#2A2A2A]" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MENTOR PROFILE VIEW
  // =========================================================================
  if (profile.role === 'mentor') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <h1 className="text-2xl font-bold text-white tracking-tight">Mentor Profile</h1>
            </div>
            <p className="text-sm text-[#8E8E8E]">
              Academic &amp; industry expertise, designation, domain, and institution.
            </p>
          </div>
          {isOwnProfile && (
            <Button size="sm" onClick={openEdit}>
              <Edit3 className="h-3.5 w-3.5" /> Edit Mentor Profile
            </Button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <SpotlightCard className="lg:col-span-4 space-y-5 h-fit">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E63946] bg-[#1E1E1E] text-3xl font-bold text-white">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="mt-3 text-xl font-bold text-white">{profile.name}</h2>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E63946]/15 border border-[#E63946]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#E63946]">
                <BadgeCheck className="h-3.5 w-3.5" /> Academic / Industry Mentor
              </div>
              <p className="mt-2 text-xs font-medium text-[#C0C0C0]">
                {profile.designation || 'Designation not set'}
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                {profile.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noreferrer"
                    className="rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] p-2 text-[#C0C0C0] hover:border-[#E63946] hover:text-white transition-colors">
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {profile.githubUrl && (
                  <a href={profile.githubUrl} target="_blank" rel="noreferrer"
                    className="rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] p-2 text-[#C0C0C0] hover:border-[#E63946] hover:text-white transition-colors">
                    <Github className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </SpotlightCard>

          <div className="lg:col-span-8 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: Briefcase, label: 'Designation', value: profile.designation },
                { icon: Layers, label: 'Domain', value: profile.domain },
                { icon: Trophy, label: 'Experience', value: `${profile.experienceYears ?? 0} Years` },
                { icon: Building2, label: 'University / Working At', value: profile.workingAt || profile.university },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-4 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                    <Icon className="h-4 w-4 text-[#E63946]" /> {label}
                  </div>
                  <p className="text-base font-semibold text-white">{value || 'Not specified'}</p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white">About &amp; Mentoring Focus</h3>
              <p className="text-sm text-[#A0A0A0]">{profile.bio || 'No mentor bio added yet.'}</p>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {(profile.skills || []).map((s) => (
                  <span key={s} className="rounded-full bg-[#2A2A2A] border border-[#3E3E3E] px-2.5 py-0.5 text-xs text-[#C0C0C0]">{s}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Sheet open={editOpen} onClose={() => setEditOpen(false)} side="right"
          title="Edit Mentor Profile" description="Update designation, domain, experience, and university">
          <form onSubmit={(e) => { e.preventDefault(); saveMentorMutation.mutate(); }} className="p-5 space-y-3.5">
            <Input label="Full Name" value={mentorForm.name} onChange={(e) => setMentorForm({ ...mentorForm, name: e.target.value })} />
            <Input label="Designation" placeholder="Associate Professor / Principal Architect" value={mentorForm.designation} onChange={(e) => setMentorForm({ ...mentorForm, designation: e.target.value })} />
            <Input label="Domain" placeholder="Distributed Systems, AI/ML, Cloud" value={mentorForm.domain} onChange={(e) => setMentorForm({ ...mentorForm, domain: e.target.value })} />
            <Input label="Experience (Years)" type="number" min={0} max={60} value={mentorForm.experienceYears} onChange={(e) => setMentorForm({ ...mentorForm, experienceYears: Number(e.target.value) })} />
            <Input label="University / Working At" placeholder="Lovely Professional University" value={mentorForm.workingAt} onChange={(e) => setMentorForm({ ...mentorForm, workingAt: e.target.value })} />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#C0C0C0]">Bio</label>
              <textarea rows={3} value={mentorForm.bio} onChange={(e) => setMentorForm({ ...mentorForm, bio: e.target.value })}
                className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3 py-2 text-sm text-[#E5E5E5] focus:outline-none focus:border-[#E63946]/50" />
            </div>
            <Input label="Expertise / Skills (comma separated)" value={mentorForm.skills} onChange={(e) => setMentorForm({ ...mentorForm, skills: e.target.value })} />
            <Input label="LinkedIn URL" value={mentorForm.linkedinUrl} onChange={(e) => setMentorForm({ ...mentorForm, linkedinUrl: e.target.value })} />
            <Button type="submit" className="w-full" loading={saveMentorMutation.isPending}>Save Mentor Profile</Button>
          </form>
        </Sheet>
      </div>
    );
  }

  // =========================================================================
  // STUDENT / TEAM LEADER PROFILE VIEW (Image 2 exact design)
  // =========================================================================
  const stats = profile.codingStats ?? {
    totalQuestions: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    totalCommits: 0,
    activeDays: 0,
    maxStreak: 0,
    currentStreak: 0,
    contestsAttended: 0,
    rating: 0,
    publicRepos: 0,
    githubFollowers: 0,
    topLanguages: [],
    badges: [],
    lastSyncedAt: undefined,
  };

  const dsaTotal = (stats.easySolved ?? 0) + (stats.mediumSolved ?? 0) + (stats.hardSolved ?? 0);
  const donutData =
    dsaTotal > 0
      ? [
          { name: 'Easy', value: stats.easySolved, color: '#10b981' },
          { name: 'Medium', value: stats.mediumSolved, color: '#f59e0b' },
          { name: 'Hard', value: stats.hardSolved, color: '#E63946' },
        ]
      : [{ name: 'Unsynced', value: 1, color: '#3A3A3A' }];

  const certs = profile.certifications ?? [];
  const username = profile.username || profile.email?.split('@')[0] || 'user';

  return (
    <div className="space-y-6">
      {/* ─── Page Header ─── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Student Developer Profile
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          </div>
          <p className="text-sm text-[#8E8E8E]">
            Live-synced GitHub &amp; LeetCode proof, academic credentials, skills &amp; certifications.
          </p>
        </div>
        {isOwnProfile && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => syncExternalMutation.mutate()}
              disabled={syncExternalMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3E3E3E] bg-[#242424] px-3.5 py-2 text-xs font-semibold text-[#C0C0C0] hover:border-[#E63946]/50 hover:text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#E63946] ${syncExternalMutation.isPending ? 'animate-spin' : ''}`} />
              Sync GitHub &amp; LeetCode
            </button>
            <button
              onClick={openEdit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#c5303c] transition-colors shadow-lg shadow-[#E63946]/20 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
            </button>
          </div>
        )}
      </div>

      {/* ─── Main Grid ─── */}
      <div className="grid gap-6 lg:grid-cols-12">

        {/* ─── LEFT CARD ─── */}
        <div className="lg:col-span-4">
          <SpotlightCard className="space-y-0 h-fit">
            {/* Avatar + Name + Username */}
            <div className="flex flex-col items-center text-center pb-5">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E63946] bg-[#2A2A2A] text-3xl font-bold text-white shadow-lg shadow-[#E63946]/20 mt-1">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="mt-4 text-xl font-bold text-white leading-tight">{profile.name}</h2>
              <div className="mt-1 flex items-center gap-1">
                <span className="text-xs font-mono text-[#8E8E8E]">@{username}</span>
                <BadgeCheck className="h-4 w-4 text-blue-400" />
              </div>
              <p className="mt-1.5 text-xs text-[#A0A0A0] italic">
                {profile.speciality || 'Student Developer'}
              </p>

              {/* Social icon buttons */}
              <div className="mt-4 flex items-center gap-2">
                {profile.githubUrl && (
                  <a href={profile.githubUrl} target="_blank" rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#363636] bg-[#1E1E1E] text-[#C0C0C0] hover:border-[#E63946]/60 hover:text-white transition-colors"
                    title="GitHub">
                    <Code2 className="h-4 w-4" />
                  </a>
                )}
                {profile.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#363636] bg-[#1E1E1E] text-[#C0C0C0] hover:border-[#E63946]/60 hover:text-white transition-colors"
                    title="LinkedIn">
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {profile.portfolioUrl && (
                  <a href={profile.portfolioUrl} target="_blank" rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#363636] bg-[#1E1E1E] text-[#C0C0C0] hover:border-[#E63946]/60 hover:text-white transition-colors"
                    title="Portfolio">
                    <Globe className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            {/* Location & University */}
            <div className="border-t border-[#2E2E2E] pt-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-[#C0C0C0]">
                <MapPin className="h-4 w-4 shrink-0 text-[#8E8E8E]" />
                <span>{profile.location || 'India'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#C0C0C0]">
                <GraduationCap className="h-4 w-4 shrink-0 text-[#8E8E8E]" />
                <span>{profile.university || profile.college || 'University not set'}</span>
              </div>
            </div>

            {/* CGPA + Semester */}
            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <div className="rounded-lg bg-[#1A1A1A] border border-[#2E2E2E] p-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">CGPA</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {profile.cgpa !== undefined ? profile.cgpa.toFixed(2) : '—'}
                </p>
              </div>
              <div className="rounded-lg bg-[#1A1A1A] border border-[#2E2E2E] p-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">SEMESTER</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {profile.semester ? `Sem ${profile.semester}` : '—'}
                </p>
              </div>
            </div>

            {/* Skills & Speciality */}
            <div className="border-t border-[#2E2E2E] mt-4 pt-4 space-y-2">
              <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">
                Skills &amp; Speciality
              </p>
              {(profile.skills || []).length === 0 ? (
                <p className="text-xs text-[#555]">No skills added yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {(profile.skills || []).map((s) => (
                    <span key={s} className="rounded-full border border-[#363636] bg-[#242424] px-2.5 py-0.5 text-xs text-[#C0C0C0]">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* External Profiles */}
            <div className="border-t border-[#2E2E2E] mt-4 pt-4 space-y-2">
              <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E8E]">
                External Profiles
              </p>
              <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-2.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-[#C0C0C0]">
                  <Code2 className="h-3.5 w-3.5 text-amber-400" /> LeetCode
                </span>
                {profile.leetcodeUrl ? (
                  <a href={profile.leetcodeUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline">
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs text-[#555]">Not linked</span>
                )}
              </div>
              <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-2.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-[#C0C0C0]">
                  <Code2 className="h-3.5 w-3.5 text-white" /> GitHub
                </span>
                {profile.githubUrl ? (
                  <a href={profile.githubUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline">
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs text-[#555]">Not linked</span>
                )}
              </div>
              {stats.lastSyncedAt && (
                <p className="text-[10px] text-[#555] pt-1">
                  Last synced: {new Date(stats.lastSyncedAt).toLocaleString()}
                </p>
              )}
            </div>
          </SpotlightCard>
        </div>

        {/* ─── RIGHT ANALYTICS ─── */}
        <div className="lg:col-span-8 space-y-5">

          {/* KPI Row: 3 cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            {/* LeetCode Questions Solved */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
              <p className="text-xs font-medium text-[#8E8E8E] leading-snug">
                LeetCode Questions Solved
              </p>
              <p className="mt-3 text-3xl font-bold text-white leading-none">
                {stats.totalQuestions ?? 0}
              </p>
              <p className="mt-2 text-[11px] text-[#555]">
                {stats.lastSyncedAt ? 'Live from LeetCode' : 'Link LeetCode & Sync'}
              </p>
            </div>

            {/* GitHub Recent Commits */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
              <p className="text-xs font-medium text-[#8E8E8E] leading-snug">
                GitHub Recent Commits
              </p>
              <p className="mt-3 text-3xl font-bold text-[#E63946] leading-none">
                {stats.totalCommits ?? 0}
              </p>
              <p className="mt-2 text-[11px] text-[#555] flex items-center gap-1">
                <GitCommitHorizontal className="h-3 w-3" />
                {stats.publicRepos ?? 0} Public Repos
              </p>
            </div>

            {/* Active Days */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
              <p className="text-xs font-medium text-[#8E8E8E] leading-snug">Active Days</p>
              <p className="mt-3 text-3xl font-bold text-white leading-none">
                {stats.activeDays ?? 0}
              </p>
              <p className="mt-2 text-[11px] text-[#555] flex items-center gap-1">
                <Flame className="h-3 w-3 text-amber-400" />
                Streak: {stats.maxStreak ?? 0}
              </p>
            </div>
          </div>

          {/* Middle row: LeetCode/GitHub card + DSA donut */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* LeetCode Contest & GitHub */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">LeetCode Contest &amp; GitHub</h3>
                <Trophy className="h-4 w-4 text-[#E63946]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#2E2E2E] bg-[#242424] p-3">
                  <p className="text-[10px] font-medium text-[#8E8E8E]">Contest Rating</p>
                  <p className="mt-1.5 text-xl font-bold text-white">
                    {stats.rating && stats.rating > 0 ? stats.rating : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#2E2E2E] bg-[#242424] p-3">
                  <p className="text-[10px] font-medium text-[#8E8E8E]">Contests</p>
                  <p className="mt-1.5 text-xl font-bold text-[#E63946]">
                    {stats.contestsAttended ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#2E2E2E] bg-[#242424] p-3">
                  <p className="text-[10px] font-medium text-[#8E8E8E]">Followers</p>
                  <p className="mt-1.5 text-xl font-bold text-white">
                    {stats.githubFollowers ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#2E2E2E] bg-[#242424] p-3">
                  <p className="text-[10px] font-medium text-[#8E8E8E]">Public Repos</p>
                  <p className="mt-1.5 text-xl font-bold text-white">
                    {stats.publicRepos ?? 0}
                  </p>
                </div>
              </div>
              {(stats.topLanguages ?? []).length > 0 && (
                <div className="pt-1">
                  <p className="text-[9px] uppercase tracking-widest text-[#8E8E8E] mb-1.5">Top Languages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(stats.topLanguages ?? []).map((lang) => (
                      <span key={lang} className="rounded-full border border-[#363636] bg-[#242424] px-2.5 py-0.5 text-xs text-blue-400">
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* DSA Question Distribution (Donut) */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">DSA Question Distribution</h3>
                <BookOpen className="h-4 w-4 text-[#8E8E8E]" />
              </div>
              <div className="flex items-center gap-4">
                <div className="relative h-36 w-36 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        innerRadius={40}
                        outerRadius={60}
                        paddingAngle={dsaTotal > 0 ? 3 : 0}
                        startAngle={90}
                        endAngle={-270}
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#1A1A1A', border: '1px solid #2E2E2E', borderRadius: 8, fontSize: 11 }}
                        itemStyle={{ color: '#C0C0C0' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xl font-bold text-white">{dsaTotal}</span>
                    <span className="text-[9px] font-medium text-[#8E8E8E] uppercase tracking-wider">SOLVED</span>
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  {[
                    { label: 'Easy', value: stats.easySolved ?? 0, color: 'text-emerald-400', bg: 'bg-emerald-400' },
                    { label: 'Medium', value: stats.mediumSolved ?? 0, color: 'text-amber-300', bg: 'bg-amber-300' },
                    { label: 'Hard', value: stats.hardSolved ?? 0, color: 'text-[#FF6B76]', bg: 'bg-[#FF6B76]' },
                  ].map(({ label, value, color, bg }) => (
                    <div key={label} className="flex items-center justify-between rounded-lg bg-[#242424] px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${bg} shrink-0`} />
                        <span className={`text-xs font-medium ${color}`}>{label}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Certifications */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#E63946]" />
                <h3 className="text-sm font-semibold text-white">Certifications</h3>
              </div>
              {isOwnProfile && (
                <button
                  onClick={openEdit}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#363636] px-3 py-1.5 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              )}
            </div>
            {certs.length === 0 ? (
              <p className="text-xs text-[#555]">No certifications added yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {certs.map((c, idx) => (
                  <div key={`${c.title}-${idx}`}
                    className="rounded-lg border border-[#2E2E2E] bg-[#242424] p-3.5 space-y-1">
                    <p className="text-sm font-semibold text-white leading-tight">{c.title}</p>
                    <p className="text-xs text-[#8E8E8E]">
                      {c.issuer}{c.issueDate ? ` · ${c.issueDate}` : ''}
                    </p>
                    {c.credentialUrl && (
                      <a href={c.credentialUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#E63946] hover:underline">
                        Verify Credential <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Synced Badges */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-[#E63946]" />
              <h3 className="text-sm font-semibold text-white">Synced Badges</h3>
            </div>
            {(stats.badges ?? []).length === 0 ? (
              <p className="text-xs text-[#555]">
                Link your LeetCode profile and click Sync GitHub &amp; LeetCode to pull earned badges.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(stats.badges ?? []).map((b) => (
                  <span key={b} className="inline-flex items-center gap-1.5 rounded-full border border-[#E63946]/30 bg-[#E63946]/10 px-3 py-1 text-xs font-medium text-[#E63946]">
                    <Award className="h-3 w-3" /> {b}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Edit Sheet (Student) ─── */}
      <Sheet open={editOpen} onClose={() => setEditOpen(false)} side="right"
        title="Edit Student Profile"
        description="Add your GitHub & LeetCode links, academics, skills & certifications">
        <form onSubmit={(e) => { e.preventDefault(); saveStudentMutation.mutate(); }} className="p-5 space-y-3.5">
          <Input label="Full Name" value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
          <Input label="Username" value={studentForm.username} onChange={(e) => setStudentForm({ ...studentForm, username: e.target.value })} />
          <Input label="Speciality" placeholder="Full-Stack & Distributed Systems" value={studentForm.speciality} onChange={(e) => setStudentForm({ ...studentForm, speciality: e.target.value })} />
          <Input label="University / College" value={studentForm.university} onChange={(e) => setStudentForm({ ...studentForm, university: e.target.value })} />
          <Input label="Location" value={studentForm.location} onChange={(e) => setStudentForm({ ...studentForm, location: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="CGPA (0-10)" type="number" step="0.01" min={0} max={10} value={studentForm.cgpa}
              onChange={(e) => setStudentForm({ ...studentForm, cgpa: Number(e.target.value) })} />
            <Input label="Semester" type="number" min={1} max={12} value={studentForm.semester}
              onChange={(e) => setStudentForm({ ...studentForm, semester: Number(e.target.value) })} />
          </div>
          <Input label="GitHub Profile URL" placeholder="https://github.com/torvalds" value={studentForm.githubUrl}
            onChange={(e) => setStudentForm({ ...studentForm, githubUrl: e.target.value })} />
          <Input label="LeetCode Profile URL" placeholder="https://leetcode.com/u/neal_wu" value={studentForm.leetcodeUrl}
            onChange={(e) => setStudentForm({ ...studentForm, leetcodeUrl: e.target.value })} />
          <Input label="LinkedIn URL" value={studentForm.linkedinUrl} onChange={(e) => setStudentForm({ ...studentForm, linkedinUrl: e.target.value })} />
          <Input label="Portfolio URL" value={studentForm.portfolioUrl} onChange={(e) => setStudentForm({ ...studentForm, portfolioUrl: e.target.value })} />
          <Input label="Skills (comma separated)" value={studentForm.skills}
            onChange={(e) => setStudentForm({ ...studentForm, skills: e.target.value })} />

          {/* Certifications Editor */}
          <div className="border-t border-[#363636] pt-3 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8E8E8E]">Certifications</h4>
            {studentForm.certifications.map((cert, idx) => (
              <div key={`${cert.title}-${idx}`}
                className="flex items-center justify-between rounded bg-[#1E1E1E] px-2.5 py-1.5 text-xs border border-[#2E2E2E]">
                <span className="truncate text-[#E5E5E5]">{cert.title} ({cert.issuer})</span>
                <button type="button"
                  onClick={() => setStudentForm({ ...studentForm, certifications: studentForm.certifications.filter((_, i) => i !== idx) })}
                  className="text-[#8E8E8E] hover:text-[#E63946] cursor-pointer ml-2">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="rounded-lg bg-[#1E1E1E] p-2.5 border border-[#363636] space-y-2">
              <Input placeholder="Certification Title (e.g. AWS Cloud Practitioner)" value={newCert.title}
                onChange={(e) => setNewCert({ ...newCert, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Issuer (e.g. AWS)" value={newCert.issuer}
                  onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })} />
                <Input placeholder="Year (e.g. 2026)" value={newCert.issueDate}
                  onChange={(e) => setNewCert({ ...newCert, issueDate: e.target.value })} />
              </div>
              <Input placeholder="Credential URL (optional)" value={newCert.credentialUrl}
                onChange={(e) => setNewCert({ ...newCert, credentialUrl: e.target.value })} />
              <button type="button"
                onClick={() => {
                  if (!newCert.title.trim() || !newCert.issuer.trim()) return;
                  setStudentForm({ ...studentForm, certifications: [...studentForm.certifications, newCert] });
                  setNewCert({ title: '', issuer: '', issueDate: '', credentialUrl: '' });
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#363636] py-2 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946]/40 hover:text-white cursor-pointer transition-colors">
                <Plus className="h-3.5 w-3.5" /> Add Certification
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" loading={saveStudentMutation.isPending}>
            Save Profile
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
