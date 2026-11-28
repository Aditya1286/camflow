import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Crown, GraduationCap, Shield, UserCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { AuthCarouselLayout } from '../../components/auth/AuthCarouselLayout';
import { SpotlightCard } from '../../components/ui/aceternity';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import type { UserRole } from '../../types';

const ROLES: Array<{ value: UserRole; label: string; icon: typeof GraduationCap }> = [
  { value: 'student', label: 'Student', icon: GraduationCap },
  { value: 'team_leader', label: 'Team Leader', icon: Crown },
  { value: 'mentor', label: 'Mentor', icon: UserCheck },
];

export function LoginPage() {
  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password, role });
      setSession(res.data.data.user, res.data.data.accessToken);
      toast.success(`Signed in as ${res.data.data.user.role.replace('_', ' ')}`);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Login failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCarouselLayout>
      <SpotlightCard className="border-[#3E3E3E] bg-[#242424] p-6 sm:p-8 shadow-2xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Sign In</h1>
          <p className="mt-1 text-xs text-[#8E8E8E]">
            Access your CampusFlow workspace
          </p>
        </div>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-[#1E1E1E] p-1 border border-[#363636]">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = role === r.value;
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E63946] text-white shadow-sm'
                    : 'text-[#A0A0A0] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{r.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="aditya@campusflow.dev"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-[#A0A0A0] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#E63946] rounded"
              />
              Remember me
            </label>
            <span className="text-[#E63946] cursor-pointer hover:underline">
              Forgot password?
            </span>
          </div>

          <Button type="submit" className="w-full h-10" loading={loading}>
            Sign In
          </Button>
        </form>

        <div className="mt-5 space-y-3 text-center">
          <p className="text-xs text-[#8E8E8E]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#E63946] hover:underline">
              Create one
            </Link>
          </p>

          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setEmail('admin@campusflow.dev');
              toast('Switched to Admin Login mode');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] px-4 py-1.5 text-xs font-medium text-[#C0C0C0] hover:border-[#E63946] hover:text-white cursor-pointer transition-colors"
          >
            <Shield className="h-3.5 w-3.5 text-[#E63946]" /> Admin Login
          </button>
        </div>
      </SpotlightCard>
    </AuthCarouselLayout>
  );
}
