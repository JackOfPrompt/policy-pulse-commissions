import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/context/AuthContext';
import { useOrg } from '@/context/OrgContext';
import { useExit } from '@/hooks/useExit';
import { supabase } from '@/lib/supabase';
import ApproveSeparationModal from './ApproveSeparationModal';
import SeparationDetailDrawer from './SeparationDetailDrawer';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import EmptyState from '@/components/shared/EmptyState';
import DataTable from '@/components/shared/DataTable';
import { format, differenceInDays, subMonths } from 'date-fns';
import { toast } from 'sonner';
import { LogOut, Users, UserMinus, TrendingDown, Clock } from 'lucide-react';
import type { SeparationRequest } from '@/types';

const statusColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-destructive/10 text-destructive',
  completed: 'bg-success/10 text-success',
};

const HRExitView: React.FC = () => {
  const { orgUser } = useAuth();
  const { org } = useOrg();
  const {
    separations, loading,
    fetchSeparations, approveSeparation, rejectSeparation,
  } = useExit();

  const [approveTarget, setApproveTarget] = useState<SeparationRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SeparationRequest | null>(null);
  const [drawerTarget, setDrawerTarget] = useState<SeparationRequest | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Analytics
  const [stats, setStats] = useState({ total: 0, resignations: 0, terminations: 0, attritionRate: 0, avgTenure: 0 });
  const [deptExits, setDeptExits] = useState<{ name: string; count: number }[]>([]);

  useEffect(() => {
    fetchSeparations();
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    if (!org?.id) return;
    const twelveMonthsAgo = subMonths(new Date(), 12).toISOString();

    const { data: exits } = await supabase
      .from('separation_requests')
      .select('separation_type, employee:employees!employee_id(date_of_joining, department_id, departments(name)), last_working_day')
      .eq('org_id', org.id)
      .eq('status', 'completed')
      .gte('created_at', twelveMonthsAgo);

    const { count: headcount } = await supabase
      .from('employees')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', org.id)
      .eq('employment_status', 'active');

    const total = exits?.length || 0;
    const resignations = exits?.filter(e => e.separation_type === 'resignation').length || 0;
    const terminations = exits?.filter(e => e.separation_type === 'termination').length || 0;
    const attritionRate = headcount ? Math.round((total / headcount) * 100) : 0;

    // Avg tenure
    let avgTenure = 0;
    if (exits?.length) {
      const tenures = exits
        .filter(e => e.last_working_day && (e.employee as any)?.date_of_joining)
        .map(e => differenceInDays(
          new Date(e.last_working_day!),
          new Date((e.employee as any).date_of_joining)
        ) / 30);
      avgTenure = tenures.length ? Math.round(tenures.reduce((s, t) => s + t, 0) / tenures.length) : 0;
    }

    setStats({ total, resignations, terminations, attritionRate, avgTenure });

    // Dept exits
    const deptMap = new Map<string, number>();
    exits?.forEach(e => {
      const deptName = (e.employee as any)?.departments?.name || 'Unknown';
      deptMap.set(deptName, (deptMap.get(deptName) || 0) + 1);
    });
    setDeptExits(Array.from(deptMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));
  };

  const pending = separations.filter(s => s.status === 'pending');
  const approved = separations.filter(s => s.status === 'approved');
  const history = separations.filter(s => ['completed', 'rejected'].includes(s.status));

  const handleRejectConfirm = async () => {
    if (!rejectTarget || !orgUser?.employee_id) return;
    const { error } = await rejectSeparation(rejectTarget.id, orgUser.employee_id);
    if (error) toast.error(error.message);
    else { toast.success('Separation rejected'); fetchSeparations(); }
    setRejectTarget(null);
  };

  const openDrawer = (sep: SeparationRequest) => {
    setDrawerTarget(sep);
    setDrawerOpen(true);
  };

  const renderSepCard = (sep: SeparationRequest, showActions = false) => {
    const emp = sep.employee;
    const daysRemaining = sep.last_working_day
      ? differenceInDays(new Date(sep.last_working_day), new Date())
      : null;

    return (
      <Card key={sep.id} className="mb-3">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary/10 text-primary text-sm">
                {emp?.first_name?.[0]}{emp?.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold">{emp?.first_name} {emp?.last_name}</span>
                <span className="text-xs text-muted-foreground">{emp?.employee_code}</span>
                <Badge variant="outline" className="capitalize text-xs">{sep.separation_type}</Badge>
                <Badge className={`text-xs ${statusColors[sep.status]}`}>{sep.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {(emp as any)?.departments?.name} · {(emp as any)?.designations?.title}
              </p>
              <p className="text-sm mt-1">
                Requested to leave on: <span className="font-medium">{format(new Date(sep.requested_date), 'PPP')}</span>
              </p>
              {sep.last_working_day && (
                <p className="text-sm">
                  LWD: <span className="font-medium text-primary">{format(new Date(sep.last_working_day), 'PPP')}</span>
                  {daysRemaining !== null && sep.status === 'approved' && (
                    <span className={`ml-2 font-bold ${daysRemaining <= 3 ? 'text-destructive' : ''}`}>
                      ({daysRemaining} days remaining)
                    </span>
                  )}
                </p>
              )}
              {sep.reason && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{sep.reason}</p>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              {showActions && (
                <>
                  <Button size="sm" onClick={() => setApproveTarget(sep)}>Approve</Button>
                  <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRejectTarget(sep)}>Reject</Button>
                </>
              )}
              {!showActions && (
                <Button size="sm" variant="outline" onClick={() => openDrawer(sep)}>View</Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <>
      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">Active Separations {pending.length > 0 && <Badge className="ml-1.5 bg-warning text-warning-foreground text-xs">{pending.length}</Badge>}</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Active */}
        <TabsContent value="active" className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h3 className="font-semibold text-base mb-3">Pending Approvals</h3>
              {pending.map(s => renderSepCard(s, true))}
            </div>
          )}

          {approved.length > 0 && (
            <div>
              <h3 className="font-semibold text-base mb-3">Active (Approved)</h3>
              {approved.map(s => renderSepCard(s))}
            </div>
          )}

          {pending.length === 0 && approved.length === 0 && (
            <EmptyState icon={LogOut} title="No active separations" description="No pending or approved exit requests." />
          )}
        </TabsContent>

        {/* History */}
        <TabsContent value="history">
          {history.length === 0 ? (
            <EmptyState icon={LogOut} title="No exit history" description="Completed and rejected separations appear here." />
          ) : (
            history.map(s => renderSepCard(s))
          )}
        </TabsContent>

        {/* Analytics */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Exits (12mo)', value: stats.total, icon: Users },
              { label: 'Resignations', value: stats.resignations, icon: LogOut },
              { label: 'Terminations', value: stats.terminations, icon: UserMinus },
              { label: 'Attrition Rate', value: `${stats.attritionRate}%`, icon: TrendingDown },
            ].map(s => (
              <Card key={s.label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2.5">
                    <s.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Average Tenure at Exit</span>
              </div>
              <p className="text-3xl font-bold">{stats.avgTenure} <span className="text-base font-normal text-muted-foreground">months</span></p>
            </CardContent>
          </Card>

          {deptExits.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Department-wise Exits (12mo)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {deptExits.map(d => (
                    <div key={d.name} className="flex items-center justify-between text-sm">
                      <span>{d.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{d.count}</span>
                        <span className="text-muted-foreground">
                          ({stats.total ? Math.round((d.count / stats.total) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Approve modal */}
      {approveTarget && (
        <ApproveSeparationModal
          open={!!approveTarget}
          onClose={() => setApproveTarget(null)}
          defaultLWD={approveTarget.last_working_day || ''}
          onApprove={async (lwd, noticeWaived) => {
            const { error } = await approveSeparation(
              approveTarget.id,
              orgUser?.employee_id || '',
              lwd,
              noticeWaived
            );
            if (!error) { fetchSeparations(); setApproveTarget(null); }
            return { error };
          }}
        />
      )}

      {/* Reject confirm */}
      <ConfirmDialog
        open={!!rejectTarget}
        onOpenChange={() => setRejectTarget(null)}
        title="Reject Separation"
        description="Are you sure you want to reject this separation request?"
        onConfirm={handleRejectConfirm}
        destructive
      />

      {/* Detail drawer */}
      <SeparationDetailDrawer
        separation={drawerTarget}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        myEmployeeId={orgUser?.employee_id || ''}
        onComplete={() => fetchSeparations()}
      />
    </>
  );
};

export default HRExitView;
