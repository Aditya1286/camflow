import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bot,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flame,
  FolderKanban,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UserCircle2,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useThemeStore } from '../../stores/themeStore';
import { useSocket } from '../../hooks/useSocket';
import { api } from '../../services/api';
import { Sheet } from '../ui/sheet';
import { Button } from '../ui/button';
import { CampusFlowAICopilot } from '../ai/CampusFlowAICopilot';

type NavGroup = {
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
  separator?: boolean;
};

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/projects', label: 'My Projects', icon: FolderKanban },
      { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
      { to: '/teams', label: 'Teams', icon: Users },
    ],
    separator: true,
  },
  {
    items: [
      { to: '/hackathon', label: 'Hackathon Mode', icon: Flame },
      { to: '/capstone', label: 'Capstone Mode', icon: GraduationCap },
      { to: '/github', label: 'GitHub Contributions', icon: GitBranch },
      { to: '/analytics', label: 'Analytics', icon: Activity },
    ],
    separator: true,
  },
  {
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/profile', label: 'My Profile', icon: UserCircle2 },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const { projectId } = useParams();
  const { user, clearSession } = useAuthStore();
  const { mode, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  useSocket(projectId);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
      navigate('/login');
    }
  };

  const renderNavGroups = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav className="flex-1 overflow-y-auto py-3 px-2">
      {NAV_GROUPS.map((group, gi) => (
        <div key={gi}>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-[#E63946]/10 text-white border-l-2 border-[#E63946]'
                        : 'text-[#9A9A9A] hover:bg-[#2A2A2A] hover:text-[#E5E5E5] border-l-2 border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#E63946]' : ''}`} />
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {isActive && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#E63946] shrink-0" />
                          )}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
          {group.separator && (
            <div className="my-2 mx-3 border-t border-[#2A2A2A]" />
          )}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#1E1E1E] text-[#C0C0C0]">
      {/* ─── Mobile/Tablet Top Navbar ─── */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#2A2A2A] bg-[#1E1E1E]/95 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-1.5 text-[#C0C0C0] hover:bg-[#2A2A2A] hover:text-white cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E63946] text-xs font-bold text-white shadow-sm shadow-[#E63946]/30">
              CF
            </div>
            <span className="text-sm font-bold text-white">
              Campus<span className="text-[#E63946]">Flow</span>
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setCopilotOpen(true)}>
            <Bot className="h-3.5 w-3.5 text-[#E63946]" />
            <span className="hidden sm:inline">AI Copilot</span>
          </Button>
          <button
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-[#A0A0A0] hover:bg-[#2A2A2A] hover:text-white cursor-pointer"
            aria-label="Toggle theme"
          >
            {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* ─── Mobile Navigation Drawer ─── */}
      <Sheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        title="CampusFlow"
        description="Plan Faster. Build Together. Ship on Time."
      >
        <div className="flex h-full flex-col justify-between">
          {renderNavGroups(false, () => setMobileMenuOpen(false))}
          <div className="border-t border-[#2A2A2A] p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-white">{user?.name}</p>
              <p className="text-[10px] uppercase text-[#8E8E8E]">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
            <Button size="sm" variant="danger" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </div>
      </Sheet>

      {/* ─── Desktop Collapsible Sidebar ─── */}
      <aside
        className={`hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col border-r border-[#2A2A2A] bg-[#171717] transition-all duration-200 ${
          collapsed ? 'lg:w-[64px]' : 'lg:w-[220px]'
        }`}
      >
        {/* Logo Header */}
        <div className="flex h-14 items-center justify-between border-b border-[#2A2A2A] px-3.5 shrink-0">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E63946] font-bold text-white text-sm shadow-sm shadow-[#E63946]/30">
              CF
            </div>
            {!collapsed && (
              <span className="truncate text-sm font-bold tracking-tight text-white">
                Campus<span className="text-[#E63946]">Flow</span>
              </span>
            )}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-md p-1 text-[#555] hover:bg-[#2A2A2A] hover:text-white cursor-pointer shrink-0"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Nav Groups */}
        {renderNavGroups(collapsed)}

        {/* Bottom Controls */}
        <div className="border-t border-[#2A2A2A] p-3 space-y-1.5 shrink-0">
          {/* AI Copilot button */}
          <button
            onClick={() => setCopilotOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg bg-[#E63946]/10 border border-[#E63946]/30 px-3 py-2 text-xs font-semibold text-white hover:bg-[#E63946]/20 cursor-pointer transition-colors"
          >
            <Bot className="h-4 w-4 shrink-0 text-[#E63946]" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">AI Copilot</span>
                <span className="rounded bg-[#2A2A2A] border border-[#363636] px-1.5 py-0.5 text-[10px] font-mono text-[#8E8E8E]">
                  ⌘K
                </span>
              </>
            )}
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#8E8E8E] hover:bg-[#2A2A2A] hover:text-white cursor-pointer transition-colors"
          >
            {mode === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!collapsed && (
              <span>{mode === 'dark' ? 'Silver Light' : 'Charcoal Dark'}</span>
            )}
          </button>

          {/* User card */}
          <div className="flex items-center justify-between rounded-lg bg-[#242424] border border-[#2E2E2E] px-2.5 py-2">
            <div className="flex items-center gap-2 overflow-hidden min-w-0">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E63946]/20 border border-[#E63946]/30 text-xs font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#E5E5E5]">{user?.name}</p>
                  <p className="truncate text-[9px] uppercase tracking-widest text-[#8E8E8E]">
                    {user?.role?.replace('_', ' ')}
                  </p>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                onClick={handleLogout}
                title="Logout"
                className="rounded p-1 text-[#555] hover:text-[#E63946] cursor-pointer shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>

      {/* ─── AI Copilot Drawer ─── */}
      <CampusFlowAICopilot
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        projectId={projectId}
      />
    </div>
  );
}
