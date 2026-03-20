import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, CalendarDays, AlertTriangle, Plus, Megaphone, Banknote, Pin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';

interface Metrics {
  totalEmployees: number;
  presentToday: number;
  pendingLeaves: number;
  onNotice: number;
}

const DashboardPage = () => {
  const { org } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [recentEmployees, setRecentEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!org) return;

    const fetchData = async () => {
      const today = new Date().toISOString().split('T')[0];

      const [empRes, attRes, leaveRes, noticeRes, annRes, recentRes] = await Promise.all([
        supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', org.id)
          .eq('employment_status', 'active'),
        supabase
          .from('attendance_logs')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', org.id)
          .eq('date', today)
          .eq('status', 'present'),
        supabase
          .from('leave_requests')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', org.id)
          .eq('status', 'pending'),
        supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', org.id)
          .eq('employment_status', 'on_notice'),
        supabase
          .from('announcements')
          .select('*')
          .eq('org_id', org.id)
          .order('is_pinned', { ascending: false })
          .order('published_at', { ascending: false })
          .limit(5),
        supabase
          .from('employees')
          .select('*, departments(name), designations(title)')
          .eq('org_id', org.id)
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      setMetrics({
        totalEmployees: empRes.count ?? 0,
        presentToday: attRes.count ?? 0,
        pendingLeaves: leaveRes.count ?? 0,
        onNotice: noticeRes.count ?? 0,
      });
      setAnnouncements(annRes.data ?? []);
      setRecentEmployees(recentRes.data ?? []);
      setLoading(false);
    };

    fetchData();
  }, [org]);

  const metricCards = [
    {
      label: 'Total Employees',
      value: metrics?.totalEmployees ?? 0,
      sub: 'Active employees',
      icon: Users,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Present Today',
      value: metrics?.presentToday ?? 0,
      sub: metrics?.totalEmployees
        ? `${Math.round(((metrics?.presentToday ?? 0) / metrics.totalEmployees) * 100)}% attendance`
        : '—',
      icon: Clock,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      label: 'Pending Leaves',
      value: metrics?.pendingLeaves ?? 0,
      sub: 'Awaiting approval',
      icon: CalendarDays,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      label: 'On Notice',
      value: metrics?.onNotice ?? 0,
      sub: 'Serving notice',
      icon: AlertTriangle,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
    },
  ];

  const quickActions = [
    { label: 'Add Employee', icon: Plus, href: '/employees/add' },
    { label: 'Apply Leave', icon: CalendarDays, href: '/leave' },
    { label: 'Add Announcement', icon: Megaphone, href: '/announcements' },
    { label: 'Run Payroll', icon: Banknote, href: '/payroll' },
  ];

  const typeColors: Record<string, string> = {
    general: 'bg-muted text-muted-foreground',
    policy: 'bg-primary/10 text-primary',
    event: 'bg-secondary/10 text-secondary',
    urgent: 'bg-destructive/10 text-destructive',
    birthday: 'bg-success/10 text-success',
    work_anniversary: 'bg-warning/10 text-warning',
  };

  return (
    <AppShell>
      <PageHeader title="Dashboard" description={`Welcome to WorkNest${org ? ` — ${org.name}` : ''}`} />

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((card) =>
          loading ? (
            <Skeleton key={card.label} className="h-24 rounded-xl" />
          ) : (
            <Card key={card.label} className="flex items-center gap-4 p-5">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.bg}`}>
                <card.icon className={`h-6 w-6 ${card.color}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="font-display text-2xl font-semibold text-foreground">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.sub}</p>
              </div>
            </Card>
          )
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-6 flex flex-wrap gap-2">
        {quickActions.map((a) => (
          <Button key={a.label} variant="outline" size="sm" onClick={() => navigate(a.href)}>
            <a.icon className="mr-1.5 h-4 w-4" />
            {a.label}
          </Button>
        ))}
      </div>

      {/* Main content: Recent Employees + Announcements */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Recent Employees */}
        <div className="lg:col-span-2">
          <Card className="p-5">
            <h3 className="font-display text-base font-semibold text-foreground mb-4">Recent Employees</h3>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : recentEmployees.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No employees yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="pb-2 font-medium text-muted-foreground">Name</th>
                      <th className="pb-2 font-medium text-muted-foreground hidden sm:table-cell">Department</th>
                      <th className="pb-2 font-medium text-muted-foreground hidden md:table-cell">Designation</th>
                      <th className="pb-2 font-medium text-muted-foreground hidden md:table-cell">Joined</th>
                      <th className="pb-2 font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEmployees.map((emp) => (
                      <tr
                        key={emp.id}
                        className="border-b border-border/50 cursor-pointer hover:bg-accent/50 transition-colors"
                        onClick={() => navigate(`/employees/${emp.id}`)}
                      >
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {emp.first_name[0]}{emp.last_name[0]}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-foreground">
                              {emp.first_name} {emp.last_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-muted-foreground hidden sm:table-cell">
                          {emp.departments?.name ?? '—'}
                        </td>
                        <td className="py-3 text-muted-foreground hidden md:table-cell">
                          {emp.designations?.title ?? '—'}
                        </td>
                        <td className="py-3 text-muted-foreground hidden md:table-cell">
                          {format(new Date(emp.date_of_joining), 'dd MMM yyyy')}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={emp.employment_status ?? 'active'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Announcements */}
        <div>
          <Card className="p-5">
            <h3 className="font-display text-base font-semibold text-foreground mb-4">Announcements</h3>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-lg" />
                ))}
              </div>
            ) : announcements.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No announcements</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann) => (
                  <div key={ann.id} className="rounded-lg border border-border p-3">
                    <div className="flex items-center gap-2 mb-1">
                      {ann.is_pinned && <Pin className="h-3 w-3 text-warning" />}
                      <Badge variant="outline" className={`text-[10px] ${typeColors[ann.type] || ''}`}>
                        {ann.type}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground line-clamp-1">{ann.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {ann.published_at ? format(new Date(ann.published_at), 'dd MMM yyyy') : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
};

export default DashboardPage;
