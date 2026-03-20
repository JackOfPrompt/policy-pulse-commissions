import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarDays,
  Banknote,
  Laptop,
  Megaphone,
  Settings,
  LogOut,
  Building2,
  X,
  Target,
  DoorOpen,
  Receipt,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

const NAV_SECTIONS = [
  {
    label: 'MAIN',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    ],
  },
  {
    label: 'PEOPLE',
    items: [
      { label: 'Employees', icon: Users, path: '/employees' },
      { label: 'Departments', icon: Building2, path: '/settings/departments' },
      { label: 'Exit Management', icon: DoorOpen, path: '/exit' },
    ],
  },
  {
    label: 'TIME & LEAVE',
    items: [
      { label: 'Attendance', icon: Clock, path: '/attendance' },
      { label: 'Leave', icon: CalendarDays, path: '/leave' },
    ],
  },
  {
    label: 'PAYROLL',
    items: [
      { label: 'Payroll', icon: Banknote, path: '/payroll' },
      { label: 'Performance', icon: Target, path: '/performance' },
    ],
  },
  {
    label: 'ASSETS & COMMS',
    items: [
      { label: 'Assets', icon: Laptop, path: '/assets' },
      { label: 'Announcements', icon: Megaphone, path: '/announcements' },
    ],
  },
  {
    label: 'SETTINGS',
    items: [
      { label: 'Settings', icon: Settings, path: '/settings' },
      { label: 'Billing', icon: Receipt, path: '/billing', roles: ['super_admin'] },
    ],
  },
];

const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const location = useLocation();
  const { signOut, org, user, role } = useAuth();

  const initials = user?.user_metadata?.full_name
    ? user.user_metadata.full_name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  const trialDaysLeft = org?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(org.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const sidebarContent = (
    <aside className="flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-display font-bold text-sm text-primary-foreground">
            W
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg font-bold text-foreground">WorkNest</span>
            {org && (
              <span className="text-xs text-muted-foreground truncate max-w-[140px]">
                {org.name}
              </span>
            )}
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1 text-muted-foreground hover:bg-accent lg:hidden">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-4">
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items
                .filter((item: any) => !item.roles || item.roles.includes(role))
                .map((item) => {
                const isActive =
                  item.path === '/dashboard'
                    ? location.pathname === '/dashboard'
                    : location.pathname.startsWith(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={onClose}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground'
                      )}
                    >
                      <item.icon className="h-4.5 w-4.5 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-sidebar-border px-3 py-3 space-y-3">
        {/* Trial badge */}
        {trialDaysLeft !== null && org?.status === 'trial' && (
          <div className="rounded-lg bg-warning/10 px-3 py-2 text-center">
            <span className="text-xs font-medium text-warning">
              {trialDaysLeft} days left in trial
            </span>
          </div>
        )}

        {/* User profile */}
        <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-1 flex-col overflow-hidden">
            <span className="truncate text-sm font-medium text-foreground">
              {user?.user_metadata?.full_name ?? user?.email ?? 'User'}
            </span>
            <span className="truncate text-xs capitalize text-muted-foreground">
              {role?.replace('_', ' ') ?? 'Member'}
            </span>
          </div>
        </div>

        {/* Sign Out */}
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block">{sidebarContent}</div>

      {/* Mobile overlay */}
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden">{sidebarContent}</div>
        </>
      )}
    </>
  );
};

export default Sidebar;
