import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Crown, GraduationCap, UserCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { AuthCarouselLayout } from '../../components/auth/AuthCarouselLayout';
import { SpotlightCard } from '../../components/ui/aceternity';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

const ROLES: Array<{
  value: 'student' | 'team_leader' | 'mentor';
  label: string;
  icon: typeof GraduationCap;
}> = [
  { value: 'student', label: 'Student', icon: GraduationCap },
  { value: 'team_leader', label: 'Team Leader', icon: Crown },
  { value: 'mentor', label: 'Mentor', icon: UserCheck },
];

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [role, setRole] = useState<'student' | 'team_leader' | 'mentor'>('student');
  const [loading, setLoading] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    const specialCharRegex = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;
    if (!specialCharRegex.test(password)) {
      toast.error('Password must contain at least one special character (!@#$%^&* etc.)');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        name,
        email,
        password,
        role,
        college,
      });
      setSession(res.data.data.user, res.data.data.accessToken);
      toast.success('Account created! Welcome to CampusFlow.');
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Registration failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCarouselLayout>
      <SpotlightCard className="border-[#3E3E3E] bg-[#242424] p-6 sm:p-8 shadow-2xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Create Account</h1>
          <p className="mt-1 text-xs text-[#8E8E8E]">
            Choose your role and launch your CampusFlow profile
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <Input
            label="Full Name"
            placeholder="Aditya Aishwarya"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="University Email"
            type="email"
            placeholder="aditya@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="University / College"
            placeholder="Lovely Professional University"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
          />
          <Input
            label="Password (min 8 chars, 1 special character)"
            type="password"
            placeholder="Min 8 chars + special symbol"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full h-10" loading={loading}>
            Create {ROLES.find((r) => r.value === role)?.label} Account
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[#8E8E8E]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#E63946] hover:underline">
            Sign in
          </Link>
        </p>
      </SpotlightCard>
    </AuthCarouselLayout>
  );
}
