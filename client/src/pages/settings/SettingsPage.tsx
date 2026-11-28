import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Button, Card, Input } from '../../components/ui/Primitives';

export function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [college, setCollege] = useState(user?.college || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skills, setSkills] = useState((user?.skills || []).join(', '));
  const [languages, setLanguages] = useState((user?.preferredLanguages || []).join(', '));
  const [roles, setRoles] = useState((user?.preferredRoles || []).join(', '));
  const [isPublicProfile, setIsPublicProfile] = useState(user?.isPublicProfile ?? true);

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      const profileRes = await api.patch('/users/me', {
        name,
        college,
        bio,
        isPublicProfile,
        preferredRoles: roles
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      const skillsRes = await api.patch('/users/me/skills', {
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredLanguages: languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      return skillsRes.data.data ?? profileRes.data.data;
    },
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success('Settings saved');
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Profile & Settings</h1>
        <p className="text-sm text-[#8E8E8E]">
          Manage your developer profile, skills for team matching, and privacy preferences.
        </p>
      </div>

      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveProfileMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="College / University"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#C0C0C0]">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] px-3.5 py-2 text-sm text-[#E5E5E5]"
            />
          </div>
          <Input
            label="Technical Skills (comma separated)"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <Input
            label="Preferred Programming Languages (comma separated)"
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
          />
          <Input
            label="Preferred Team Roles (comma separated)"
            value={roles}
            onChange={(e) => setRoles(e.target.value)}
          />

          <label className="flex items-center gap-2.5 text-sm text-[#C0C0C0] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublicProfile}
              onChange={(e) => setIsPublicProfile(e.target.checked)}
              className="accent-[#E63946]"
            />
            Show my profile in Team Discovery & Skill Matching
          </label>

          <div className="pt-2">
            <Button type="submit" loading={saveProfileMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
