import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isToday, isWeekend } from 'date-fns';
import { Plus, CalendarDays, Clock, CheckCircle, XCircle, Ban, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import LeaveBalanceCards from './LeaveBalanceCards';
import LeaveRequestCard from './LeaveRequestCard';
import ApplyLeaveModal from './ApplyLeaveModal';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveRequest } from '@/types';

const STATUS_TABS = ['all', 'pending', 'approved', 'rejected', 'cancelled'] as const;

const emptyMessages: Record<string, { icon: React.ElementType; title: string; subtitle: string }> = {
  all: { icon: CalendarDays, title: 'No leave requests yet', subtitle: 'Click "Apply Leave" to plan your time off' },
  pending: { icon: Clock, title: 'No pending requests', subtitle: 'All caught up!' },
  approved: { icon: CheckCircle, title: 'No approved leaves', subtitle: 'No leaves approved yet this year' },
  rejected: { icon: XCircle, title: 'No rejected requests', subtitle: '' },
  cancelled: { icon: Ban, title: 'No cancelled requests', subtitle: '' },
};

const EmployeeLeaveView: React.FC = () => {
  const { orgUser, org } = useAuth();
  const leave = useLeave();
  const employeeId = orgUser?.employee_id || '';

  const [activeTab, setActiveTab] = useState<string>('all');
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [approvedLeaves, setApprovedLeaves] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const fetchRequests = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const data = await leave.getLeaveRequests({
        employeeId,
        status: activeTab !== 'all' ? activeTab : undefined,
      });
      setRequests(data);
      // Get pending count
      const pending = activeTab === 'all'
        ? data.filter(r => r.status === 'pending').length
        : 0;
      if (activeTab === 'all') setPendingCount(pending);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [employeeId, activeTab]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // Fetch calendar data
  useEffect(() => {
    if (!employeeId || !org?.id) return;
    const start = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const end = format(endOfMonth(new Date()), 'yyyy-MM-dd');
    supabase
      .from('leave_requests')
      .select('from_date, to_date, days_requested, leave_type:leave_types(name, code)')
      .eq('org_id', org.id)
      .eq('employee_id', employeeId)
      .eq('status', 'approved')
      .gte('to_date', start)
      .lte('from_date', end)
      .then(({ data }) => setApprovedLeaves(data || []));
  }, [employeeId, org?.id]);

  const handleCancel = async (id: string) => {
    try {
      await leave.cancelLeave(id);
      toast.success('Leave request cancelled');
      fetchRequests();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Calendar map
  const calendarLeaveDates = new Set<string>();
  approvedLeaves.forEach(l => {
    const days = eachDayOfInterval({ start: parseISO(l.from_date), end: parseISO(l.to_date) });
    days.forEach(d => calendarLeaveDates.add(format(d, 'yyyy-MM-dd')));
  });

  const calStart = startOfMonth(new Date());
  const calEnd = endOfMonth(new Date());
  const calDays = eachDayOfInterval({ start: calStart, end: calEnd });
  const calStartDay = (getDay(calStart) + 6) % 7;

  return (
    <div className="space-y-6">
      {/* Section 1 — Balances */}
      {employeeId && <LeaveBalanceCards employeeId={employeeId} />}

      {/* Section 2 — Requests */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">My Leave Requests</h3>
          <Button onClick={() => setApplyOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Apply Leave
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {STATUS_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors capitalize',
                activeTab === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent'
              )}
            >
              {tab}
              {tab === 'pending' && pendingCount > 0 && (
                <span className="ml-1.5 rounded-full bg-primary-foreground text-primary px-1.5 py-0.5 text-[10px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Request list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
          </div>
        ) : requests.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              {(() => {
                const msg = emptyMessages[activeTab] || emptyMessages.all;
                const Icon = msg.icon;
                return (
                  <>
                    <Icon className="h-10 w-10 text-muted-foreground mb-3" />
                    <p className="text-sm font-medium text-foreground">{msg.title}</p>
                    {msg.subtitle && <p className="text-xs text-muted-foreground mt-1">{msg.subtitle}</p>}
                  </>
                );
              })()}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {requests.map(req => (
              <LeaveRequestCard
                key={req.id}
                request={req}
                viewMode="employee"
                onCancel={handleCancel}
                onWithdraw={handleCancel}
              />
            ))}
          </div>
        )}
      </div>

      {/* Section 3 — Calendar */}
      <Collapsible open={calendarOpen} onOpenChange={setCalendarOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between text-sm font-semibold text-foreground">
            My Leave Calendar
            <span className="text-xs text-muted-foreground">{calendarOpen ? '▲' : '▼'}</span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="mt-2">
            <CardContent className="pt-4">
              <div className="grid grid-cols-7 gap-px rounded-lg border border-border overflow-hidden bg-border">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                  <div key={d} className="bg-muted py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
                ))}
                {Array.from({ length: calStartDay }).map((_, i) => (
                  <div key={`e-${i}`} className="bg-card h-10" />
                ))}
                {calDays.map(day => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const hasLeave = calendarLeaveDates.has(dateStr);
                  const weekend = isWeekend(day);
                  const today = isToday(day);
                  return (
                    <div
                      key={dateStr}
                      className={cn(
                        'bg-card h-10 flex items-center justify-center text-xs font-medium transition-colors',
                        hasLeave && 'bg-primary/10 text-primary',
                        weekend && !hasLeave && 'text-muted-foreground/50',
                        today && 'ring-2 ring-primary ring-inset',
                      )}
                    >
                      {format(day, 'd')}
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded bg-primary/10 border border-primary/30" /> Approved leave
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded bg-card border border-border" /> Weekend
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded bg-card ring-2 ring-primary" /> Today
                </span>
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Apply modal */}
      {employeeId && (
        <ApplyLeaveModal
          employeeId={employeeId}
          open={applyOpen}
          onClose={() => setApplyOpen(false)}
          onSuccess={fetchRequests}
        />
      )}
    </div>
  );
};

export default EmployeeLeaveView;
