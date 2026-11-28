import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Flame,
  GitBranch,
  GraduationCap,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  BackgroundBeams,
  BentoGrid,
  BentoGridItem,
  MovingBorderPill,
  TextGenerateEffect,
} from '../components/ui/aceternity';

const FEATURES = [
  {
    icon: <Flame className="h-5 w-5" />,
    title: 'Hackathon Mode',
    desc: 'Server-synced 24h/36h/48h countdown, 9 sprint milestones, emergency blocker alerts, and demo readiness scoring.',
    span: 'lg:col-span-2',
  },
  {
    icon: <GraduationCap className="h-5 w-5" />,
    title: 'Capstone Defense Mode',
    desc: '10-phase academic workflow, mentor feedback & phase approvals, and submission readiness checklists.',
    span: '',
  },
  {
    icon: <GitBranch className="h-5 w-5" />,
    title: 'Verified GitHub Proof',
    desc: 'Official OAuth, REST sync & HMAC-verified webhooks linking commits, PRs, and reviews directly to tasks.',
    span: '',
  },
  {
    icon: <ShieldAlert className="h-5 w-5" />,
    title: 'Team Risk Radar',
    desc: 'Rule-based early warning engine detecting overdue tasks, workload imbalance, and dependency bottlenecks.',
    span: '',
  },
  {
    icon: <Bot className="h-5 w-5" />,
    title: 'CampusFlow AI Copilot',
    desc: 'Context-aware project assistant for sprint prioritization, risk summaries, and deadline readiness.',
    span: '',
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: 'Smart Team Formation',
    desc: 'Discover teammates by stack & role with transparent skill-gap matching scores.',
    span: '',
  },
  {
    icon: <Activity className="h-5 w-5" />,
    title: 'PDF Reports & Analytics',
    desc: 'Exportable contribution proof, progress summaries, and capstone submission reports.',
    span: 'sm:col-span-2 lg:col-span-2',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#1E1E1E] text-[#C0C0C0]">
      <header className="border-b border-[#333333] bg-[#1E1E1E]/90 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E63946] font-bold text-white">
              CF
            </div>
            <span className="text-base sm:text-lg font-bold text-white">
              Campus<span className="text-[#E63946]">Flow</span>
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <BackgroundBeams />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <MovingBorderPill>
            Built for College Hackathons & Capstone Teams
          </MovingBorderPill>

          <h1 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            <TextGenerateEffect words="Plan Faster. Build Together." />{' '}
            <span className="text-[#E63946]">Ship on Time.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base text-[#A0A0A0]">
            The student-first project execution ecosystem. Manage sprints, verify real GitHub
            contributions, spot team risks early, and defend your capstone with confidence.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto">
                Launch Your Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Sign In to Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <BentoGrid>
          {FEATURES.map((f) => (
            <BentoGridItem
              key={f.title}
              className={f.span}
              icon={f.icon}
              title={f.title}
              description={f.desc}
            />
          ))}
        </BentoGrid>
      </section>
    </div>
  );
}
