import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Users, Clock, ArrowLeftRight,
  FileText, Megaphone, Receipt, LogOut, X, ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useGroup } from '@/hooks/useGroup';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const GROUP_NAV = [
  { label: 'Group Dashboard', icon: LayoutDashboard, path: '/group/dashboard' },
  { label: 'Subsidiaries', icon: Building2, path: '/group/subsidiaries' },
  { label: 'All Employees', icon: Users, path: '/group/employees' },
  { label: 'Group Attendance', icon: Clock, path: '/group/attendance' },
  { label: 'Transfers', icon: ArrowLeftRight, path: '/group/transfers' },
  { label: 'Shared Policies', icon: FileText, path: '/group/policies' },
  { label: 'Group Announcements', icon: Megaphone, path: '/group/announcements' },
  { label: 'Billing', icon: Receipt, path: '/group/billing' },
];

interface Props {
  children: React.ReactNode;
}

export default function GroupAdminShell({ children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { group, subsidiaries, fetchSubsidiaries } = useGroup();

  React.useEffect(() => {
    fetchSubsidiaries();
  }, [fetchSubsidiaries]);

  const initials = user?.user_metadata?.full_name
    ? user.user_metadata.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  const sidebar = (
    <aside className="flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar">
      {/* Group brand header */}
      <div className="bg-indigo-950 px-4 py-5 border-b border-indigo-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-700 font-bold text-sm text-white">
              🏛
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold text-indigo-50">
                {group?.name || 'Group'}
              </span>
              <span className="text-xs text-indigo-300">
                {subsidiaries.length} subsidiaries
              </span>
            </div>
          </div>
          {sidebarOpen && (
            <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1 text-indigo-300 hover:bg-indigo-800 lg:hidden">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Group navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
          GROUP ADMIN
        </p>
        <ul className="space-y-0.5 mb-4">
          {GROUP_NAV.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-100'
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

        {/* Subsidiary switcher */}
        <div className="border-t border-sidebar-border pt-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Switch Subsidiary
          </p>
          <select
            value={sessionStorage.getItem('group_selected_org') || ''}
            onChange={(e) => {
              if (e.target.value) {
                sessionStorage.setItem('group_selected_org', e.target.value);
                navigate('/dashboard');
              } else {
                sessionStorage.removeItem('group_selected_org');
                navigate('/group/dashboard');
              }
            }}
            className="w-full text-xs rounded-lg px-3 py-2 bg-indigo-950 text-indigo-200 border border-indigo-700 focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">← Back to Group View</option>
            {subsidiaries.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.subsidiary_code ? `[${s.subsidiary_code}]` : ''}
              </option>
            ))}
          </select>
        </div>
      </nav>

      {/* Bottom user section */}
      <div className="border-t border-sidebar-border px-3 py-3 space-y-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-indigo-600 text-xs text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-1 flex-col overflow-hidden">
            <span className="truncate text-sm font-medium text-foreground">
              {user?.user_metadata?.full_name ?? user?.email ?? 'User'}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Group Admin
            </span>
          </div>
        </div>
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
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">{sidebar}</div>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden">{sidebar}</div>
        </>
      )}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-1 text-muted-foreground hover:bg-accent">
            <LayoutDashboard className="h-5 w-5" />
          </button>
          <span className="font-display font-bold text-foreground">{group?.name || 'Group'}</span>
        </div>
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
