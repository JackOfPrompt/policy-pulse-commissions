import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths } from 'date-fns';
import { Check, X as XIcon, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import LeaveStatusBadge from '@/components/shared/LeaveStatusBadge';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveRequest } from '@/types';

const LEAVE_TYPE_COLORS: Record<string, string> = {
  AL: 'bg-primary/20 text-primary',
  SL: 'bg-destructive/20 text-destructive',
  CL: 'bg-warning/20 text-warning',
  ML: 'bg-pink-200 text-pink-700',
  PL: 'bg-blue-200 text-blue-700',
};

const ManagerLeaveView: React.FC = () => {
  const { org, orgUser } = useAuth();
  const leaveHook = useLeave();

  const [pendingRequests, setPendingRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState<{ id: string; note: string } | null>(null);
  const [calMonth, setCalMonth] = useState(new Date());
  const [calLeaves, setCalLeaves] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!org?.id || !orgUser?.employee_id) return;
    setLoading(true);
    try {
      // Get direct reports
      const { data: directReports } = await supabase
        .from('employees')
        .select('id')
        .eq('org_id', org.id)
        .eq('manager_id', orgUser.employee_id);

      const directReportIds = directReports?.map(e => e.id) || [];

      // Get all pending requests and filter for direct reports
      const allPending = await leaveHook.getLeaveRequests({ status: 'pending' });
      setPendingRequests(allPending.filter(r => directReportIds.includes(r.employee_id)));

      // Calendar data
      const start = format(startOfMonth(calMonth), 'yyyy-MM-dd');
      const end = format(endOfMonth(calMonth), 'yyyy-MM-dd');
      const { data: calData } = await supabase
        .from('leave_requests')
        .select('*, employee:employees!employee_id(first_name, last_name), leave_type:leave_types(code)')
        .eq('org_id', org.id)
        .eq('status', 'approved')
        .gte('to_date', start)
        .lte('from_date', end)
        .in('employee_id', directReportIds.length > 0 ? directReportIds : ['00000000-0000-0000-0000-000000000000']);
      setCalLeaves(calData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [org?.id, orgUser?.employee_id, calMonth]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleApprove = async (id: string) => {
    try {
      await leaveHook.approveLeave(id);
      toast.success('Leave approved');
      fetchData();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleReject = async () => {
    if (!rejectModal?.note.trim()) { toast.error('Rejection reason is required'); return; }
    try {
      await leaveHook.rejectLeave(rejectModal.id, rejectModal.note);
      toast.success('Leave rejected');
      setRejectModal(null);
      fetchData();
    } catch (err: any) { toast.error(err.message); }
  };

  const calStart = startOfMonth(calMonth);
  const calEnd = endOfMonth(calMonth);
  const calDays = eachDayOfInterval({ start: calStart, end: calEnd });
  const calStartDay = (getDay(calStart) + 6) % 7;

  function getLeavesForDate(dateStr: string) {
    return calLeaves.filter(l => l.from_date <= dateStr && l.to_date >= dateStr);
  }

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Pending Approvals */}
      <div>
        <h3 className="mb-3 text-lg font-semibold text-foreground">Pending Approvals</h3>
        {pendingRequests.length === 0 ? (
          <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">🎉 No pending requests from your team!</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map(req => {
              const emp = (req as any).employee;
              const lt = (req as any).leave_type;
              return (
                <Card key={req.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {emp ? `${emp.first_name[0]}${emp.last_name[0]}` : '??'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-foreground">{emp ? `${emp.first_name} ${emp.last_name}` : '—'}</p>
                          <p className="text-xs text-muted-foreground">{emp?.employee_code}</p>
                        </div>
                      </div>
                      <LeaveStatusBadge status="pending" />
                    </div>
                    <div className="mt-3 space-y-1">
                      <p className="text-sm">
                        <Badge variant="secondary" className="mr-2 text-xs">{lt?.code}</Badge>
                        {lt?.name} • {req.days_requested} day{req.days_requested > 1 ? 's' : ''}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        📅 {format(parseISO(req.from_date), 'dd MMM')} – {format(parseISO(req.to_date), 'dd MMM yyyy')}
                      </p>
                      {req.reason && <p className="text-sm text-muted-foreground">💬 "{req.reason}"</p>}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" onClick={() => handleApprove(req.id)}>
                        <Check className="mr-1 h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRejectModal({ id: req.id, note: '' })}>
                        <XIcon className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Team Mini Calendar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Team Calendar</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setCalMonth(subMonths(calMonth, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-sm font-medium min-w-[120px] text-center">{format(calMonth, 'MMMM yyyy')}</span>
            <Button variant="ghost" size="icon" onClick={() => setCalMonth(addMonths(calMonth, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px rounded-lg border border-border overflow-hidden bg-border">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div key={d} className="bg-muted py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
            ))}
            {Array.from({ length: calStartDay }).map((_, i) => (
              <div key={`e-${i}`} className="bg-card h-20" />
            ))}
            {calDays.map(day => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const dayLeaves = getLeavesForDate(dateStr);
              return (
                <div key={dateStr} className="bg-card h-20 p-1 overflow-hidden">
                  <span className="text-xs text-muted-foreground">{format(day, 'd')}</span>
                  <div className="mt-0.5 space-y-0.5">
                    {dayLeaves.slice(0, 2).map((l: any, i: number) => (
                      <div key={i} className={cn('truncate rounded px-1 py-0.5 text-[10px] font-medium', LEAVE_TYPE_COLORS[l.leave_type?.code] || 'bg-muted text-muted-foreground')}>
                        {l.employee?.first_name} {l.employee?.last_name?.[0]}.
                      </div>
                    ))}
                    {dayLeaves.length > 2 && <span className="text-[10px] text-muted-foreground">+{dayLeaves.length - 2} more</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Reject modal */}
      <Dialog open={!!rejectModal} onOpenChange={() => setRejectModal(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Leave Request</DialogTitle></DialogHeader>
          <div>
            <Label>Reason for rejection *</Label>
            <Textarea value={rejectModal?.note || ''} onChange={e => setRejectModal(r => r ? { ...r, note: e.target.value } : null)} placeholder="Enter reason..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject}>Confirm Rejection</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManagerLeaveView;
