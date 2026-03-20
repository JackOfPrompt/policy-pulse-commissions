import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO, isFuture } from 'date-fns';
import { Plus, Loader2, X, CalendarIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import LeaveStatusBadge from '@/components/shared/LeaveStatusBadge';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveBalance, LeaveRequest, LeaveType } from '@/types';

const MyLeaveView: React.FC = () => {
  const { orgUser } = useAuth();
  const leave = useLeave();

  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [detailModal, setDetailModal] = useState<LeaveRequest | null>(null);

  // Apply form state
  const [form, setForm] = useState({
    leave_type_id: '',
    from_date: undefined as Date | undefined,
    to_date: undefined as Date | undefined,
    is_half_day: false,
    half_day_session: 'morning' as 'morning' | 'afternoon',
    reason: '',
  });
  const [calcResult, setCalcResult] = useState<{ days: number; sandwichDaysAdded: number; breakdown: Array<{ date: string; type: string }> } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    if (!orgUser?.employee_id) return;
    try {
      setLoading(true);
      const [bal, types, reqs] = await Promise.all([
        leave.getLeaveBalances(orgUser.employee_id),
        leave.getLeaveTypes(),
        leave.getLeaveRequests({ employeeId: orgUser.employee_id }),
      ]);
      setBalances(bal);
      setLeaveTypes(types);
      setRequests(reqs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [orgUser?.employee_id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Live duration calculator
  useEffect(() => {
    if (!form.from_date || !form.to_date) {
      setCalcResult(null);
      return;
    }
    const calculate = async () => {
      try {
        const result = await leave.calculateLeaveDays(
          format(form.from_date!, 'yyyy-MM-dd'),
          format(form.to_date!, 'yyyy-MM-dd'),
          form.is_half_day,
          { working_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], sandwich_rule_enabled: true }
        );
        setCalcResult(result);
      } catch { setCalcResult(null); }
    };
    calculate();
  }, [form.from_date, form.to_date, form.is_half_day]);

  const handleApply = async () => {
    if (!form.leave_type_id || !form.from_date || !form.to_date || form.reason.length < 10) {
      toast.error('Please fill all required fields (reason must be at least 10 characters)');
      return;
    }
    try {
      setSubmitting(true);
      await leave.applyLeave({
        leave_type_id: form.leave_type_id,
        from_date: format(form.from_date, 'yyyy-MM-dd'),
        to_date: format(form.to_date, 'yyyy-MM-dd'),
        is_half_day: form.is_half_day,
        half_day_session: form.is_half_day ? form.half_day_session : undefined,
        reason: form.reason,
      });
      toast.success('Leave application submitted!');
      setSheetOpen(false);
      setForm({ leave_type_id: '', from_date: undefined, to_date: undefined, is_half_day: false, half_day_session: 'morning', reason: '' });
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await leave.cancelLeave(id);
      toast.success('Leave request cancelled');
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getBalanceColor = (used: number, allocated: number) => {
    if (allocated === 0) return 'bg-muted';
    const pct = used / allocated;
    if (pct >= 0.9) return 'bg-destructive';
    if (pct >= 0.6) return 'bg-warning';
    return 'bg-success';
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Top action */}
      <div className="flex justify-end">
        <Button onClick={() => setSheetOpen(true)}>
          <Plus className="mr-1 h-4 w-4" /> Apply Leave
        </Button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {balances.map((bal) => {
          const lt = bal.leave_type;
          const pct = bal.allocated > 0 ? (bal.used / bal.allocated) * 100 : 0;
          return (
            <Card key={bal.id}>
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-foreground">{lt?.name || 'Unknown'}</h4>
                  <Badge variant="secondary" className="text-xs">{lt?.code}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Available</p>
                <p className="text-3xl font-bold text-foreground">{bal.balance}</p>
                <Progress value={pct} className={cn('mt-2 h-2', getBalanceColor(bal.used, bal.allocated))} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Used: {bal.used} / {bal.allocated}
                </p>
                {bal.carried_forward > 0 && (
                  <Badge variant="outline" className="mt-1 text-[10px]">
                    +{bal.carried_forward} carried forward
                  </Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
        {balances.length === 0 && (
          <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
            No leave balances found for this year.
          </p>
        )}
      </div>

      {/* Leave History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Leave History</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No leave requests yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium">
                      {(req as any).leave_type?.name || '—'}
                    </TableCell>
                    <TableCell>{format(parseISO(req.from_date), 'dd MMM')}</TableCell>
                    <TableCell>{format(parseISO(req.to_date), 'dd MMM')}</TableCell>
                    <TableCell>{req.days_requested}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {req.applied_on ? format(parseISO(req.applied_on), 'dd MMM yyyy') : '—'}
                    </TableCell>
                    <TableCell><LeaveStatusBadge status={req.status} /></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailModal(req)}>
                          View
                        </Button>
                        {req.status === 'pending' && (
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleCancel(req.id)}>
                            Cancel
                          </Button>
                        )}
                        {req.status === 'approved' && isFuture(parseISO(req.from_date)) && (
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleCancel(req.id)}>
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Apply Leave Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Apply for Leave</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-5">
            <div>
              <Label>Leave Type *</Label>
              <Select value={form.leave_type_id} onValueChange={(v) => setForm(f => ({ ...f, leave_type_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select leave type" /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((lt) => {
                    const bal = balances.find(b => b.leave_type_id === lt.id);
                    return (
                      <SelectItem key={lt.id} value={lt.id}>
                        {lt.name} ({bal?.balance ?? 0} days available)
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>From Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !form.from_date && 'text-muted-foreground')}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {form.from_date ? format(form.from_date, 'PPP') : 'Pick date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={form.from_date} onSelect={(d) => setForm(f => ({ ...f, from_date: d }))} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>To Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !form.to_date && 'text-muted-foreground')}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {form.to_date ? format(form.to_date, 'PPP') : 'Pick date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={form.to_date} onSelect={(d) => setForm(f => ({ ...f, to_date: d }))} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label>Half Day?</Label>
              <Switch checked={form.is_half_day} onCheckedChange={(v) => setForm(f => ({ ...f, is_half_day: v }))} />
            </div>

            {form.is_half_day && (
              <RadioGroup value={form.half_day_session} onValueChange={(v) => setForm(f => ({ ...f, half_day_session: v as 'morning' | 'afternoon' }))}>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="morning" id="morning" />
                    <Label htmlFor="morning">Morning</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="afternoon" id="afternoon" />
                    <Label htmlFor="afternoon">Afternoon</Label>
                  </div>
                </div>
              </RadioGroup>
            )}

            {/* Duration display */}
            {calcResult && (
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-sm font-medium text-foreground">
                  {calcResult.days} working day{calcResult.days !== 1 ? 's' : ''}
                </p>
                {calcResult.sandwichDaysAdded > 0 && (
                  <p className="mt-1 text-xs text-warning">
                    ⚠️ Includes {calcResult.sandwichDaysAdded} day{calcResult.sandwichDaysAdded > 1 ? 's' : ''} (sandwich rule applied)
                  </p>
                )}
                {calcResult.breakdown.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {calcResult.breakdown.map((d) => (
                      <Badge
                        key={d.date}
                        variant="outline"
                        className={cn(
                          'text-[10px]',
                          d.type === 'leave' && 'bg-primary/10 text-primary',
                          d.type === 'holiday' && 'bg-muted text-muted-foreground',
                          d.type === 'weekend' && 'bg-muted text-muted-foreground',
                          d.type === 'sandwich' && 'bg-warning/10 text-warning',
                        )}
                      >
                        {format(parseISO(d.date), 'dd MMM')} {d.type === 'leave' ? '✓' : d.type === 'sandwich' ? '⚡' : `(${d.type})`}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <Label>Reason * <span className="text-xs text-muted-foreground">(min 10 chars)</span></Label>
              <Textarea
                value={form.reason}
                onChange={(e) => setForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="Reason for leave..."
                rows={3}
              />
            </div>

            {/* Show document requirement */}
            {form.leave_type_id && leaveTypes.find(lt => lt.id === form.leave_type_id)?.requires_document && (
              <p className="text-xs text-warning">📎 This leave type requires a supporting document.</p>
            )}
          </div>
          <SheetFooter className="mt-6">
            <Button variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
            <Button onClick={handleApply} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Application
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Leave Detail Modal */}
      <Dialog open={!!detailModal} onOpenChange={() => setDetailModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {(detailModal as any)?.leave_type?.name || 'Leave'} — {detailModal?.days_requested} day{detailModal?.days_requested !== 1 ? 's' : ''}
            </DialogTitle>
          </DialogHeader>
          {detailModal && (
            <div className="space-y-3">
              <p className="text-sm text-foreground">
                {format(parseISO(detailModal.from_date), 'dd MMM yyyy')} – {format(parseISO(detailModal.to_date), 'dd MMM yyyy')}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Status:</span>
                <LeaveStatusBadge status={detailModal.status} />
                {(detailModal as any).actioned_by_employee && (
                  <span className="text-xs text-muted-foreground">
                    by {(detailModal as any).actioned_by_employee.first_name} {(detailModal as any).actioned_by_employee.last_name}
                    {detailModal.actioned_on && ` on ${format(parseISO(detailModal.actioned_on), 'dd MMM')}`}
                  </span>
                )}
              </div>
              {detailModal.reason && (
                <div>
                  <p className="text-xs text-muted-foreground">Reason</p>
                  <p className="text-sm text-foreground">{detailModal.reason}</p>
                </div>
              )}
              {detailModal.rejection_note && (
                <div>
                  <p className="text-xs text-destructive">Rejection reason</p>
                  <p className="text-sm text-foreground">{detailModal.rejection_note}</p>
                </div>
              )}
              {detailModal.half_day_session && (
                <p className="text-xs text-muted-foreground capitalize">Half day: {detailModal.half_day_session} session</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating button (mobile) */}
      <Button
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg sm:hidden"
        size="icon"
        onClick={() => setSheetOpen(true)}
      >
        <Plus className="h-6 w-6" />
      </Button>
    </div>
  );
};

export default MyLeaveView;
