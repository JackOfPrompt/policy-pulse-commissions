import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths } from 'date-fns';
import { Search, Download, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Loader2, Check, X as XIcon, CalendarIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import LeaveStatusBadge from '@/components/shared/LeaveStatusBadge';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveRequest, LeaveType, Holiday } from '@/types';

const INDIA_HOLIDAYS_2026: Omit<Holiday, 'id' | 'org_id'>[] = [
  { name: 'New Year', date: '2026-01-01', type: 'national' },
  { name: 'Republic Day', date: '2026-01-26', type: 'national' },
  { name: 'Holi', date: '2026-03-04', type: 'national' },
  { name: 'Good Friday', date: '2026-04-03', type: 'national' },
  { name: 'Dr. Ambedkar Jayanti', date: '2026-04-14', type: 'national' },
  { name: 'Labour Day', date: '2026-05-01', type: 'national' },
  { name: 'Independence Day', date: '2026-08-15', type: 'national' },
  { name: 'Gandhi Jayanti', date: '2026-10-02', type: 'national' },
  { name: 'Dussehra', date: '2026-10-20', type: 'national' },
  { name: 'Diwali', date: '2026-11-08', type: 'national' },
  { name: 'Christmas', date: '2026-12-25', type: 'national' },
];

const LEAVE_TYPE_COLORS: Record<string, string> = {
  AL: 'bg-primary/20 text-primary',
  SL: 'bg-destructive/20 text-destructive',
  CL: 'bg-warning/20 text-warning',
  ML: 'bg-pink-200 text-pink-700',
  PL: 'bg-blue-200 text-blue-700',
  CO: 'bg-emerald-200 text-emerald-700',
  LOP: 'bg-gray-200 text-gray-600',
};

const HRLeaveView: React.FC = () => {
  const { org } = useAuth();
  const leaveHook = useLeave();

  // Pending tab
  const [pendingRequests, setPendingRequests] = useState<LeaveRequest[]>([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState<{ id: string; note: string } | null>(null);

  // All requests tab
  const [allRequests, setAllRequests] = useState<LeaveRequest[]>([]);
  const [allLoading, setAllLoading] = useState(false);
  const [allSearch, setAllSearch] = useState('');
  const [allStatusFilter, setAllStatusFilter] = useState('all');

  // Team calendar tab
  const [calMonth, setCalMonth] = useState(new Date());
  const [calLeaves, setCalLeaves] = useState<any[]>([]);
  const [calLoading, setCalLoading] = useState(false);

  // Leave types tab
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [ltLoading, setLtLoading] = useState(false);
  const [ltModal, setLtModal] = useState<{ open: boolean; editing?: LeaveType }>({ open: false });
  const [ltForm, setLtForm] = useState({
    name: '', code: '', days_per_year: '12', is_paid: true, carry_forward: false,
    max_carry_forward: '0', requires_document: false, applicable_gender: 'all' as 'all' | 'male' | 'female',
    min_days: '0.5', max_days: '',
  });

  // Holidays tab
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [holLoading, setHolLoading] = useState(false);
  const [holModal, setHolModal] = useState<{ open: boolean; editing?: Holiday }>({ open: false });
  const [holForm, setHolForm] = useState({ name: '', date: undefined as Date | undefined, type: 'national' as Holiday['type'] });

  // Fetch pending
  const fetchPending = useCallback(async () => {
    setPendingLoading(true);
    try {
      const data = await leaveHook.getLeaveRequests({ status: 'pending' });
      setPendingRequests(data);
    } catch (err) { console.error(err); }
    finally { setPendingLoading(false); }
  }, []);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  const handleApprove = async (id: string) => {
    try {
      await leaveHook.approveLeave(id);
      toast.success('Leave approved');
      fetchPending();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectModal.note.trim()) { toast.error('Rejection reason is required'); return; }
    try {
      await leaveHook.rejectLeave(rejectModal.id, rejectModal.note);
      toast.success('Leave rejected');
      setRejectModal(null);
      fetchPending();
    } catch (err: any) { toast.error(err.message); }
  };

  // Fetch all
  const fetchAll = useCallback(async () => {
    setAllLoading(true);
    try {
      const data = await leaveHook.getLeaveRequests({ status: allStatusFilter });
      setAllRequests(data);
    } catch (err) { console.error(err); }
    finally { setAllLoading(false); }
  }, [allStatusFilter]);

  // Team calendar
  const fetchCalendar = useCallback(async () => {
    if (!org?.id) return;
    setCalLoading(true);
    try {
      const start = format(startOfMonth(calMonth), 'yyyy-MM-dd');
      const end = format(endOfMonth(calMonth), 'yyyy-MM-dd');
      const { data } = await supabase
        .from('leave_requests')
        .select('*, employee:employees!employee_id(first_name, last_name), leave_type:leave_types(code)')
        .eq('org_id', org.id)
        .eq('status', 'approved')
        .gte('to_date', start)
        .lte('from_date', end);
      setCalLeaves(data || []);
    } catch (err) { console.error(err); }
    finally { setCalLoading(false); }
  }, [org?.id, calMonth]);

  // Leave types
  const fetchLeaveTypes = useCallback(async () => {
    setLtLoading(true);
    try { setLeaveTypes(await leaveHook.getLeaveTypes()); }
    catch (err) { console.error(err); }
    finally { setLtLoading(false); }
  }, []);

  // Holidays
  const fetchHolidays = useCallback(async () => {
    setHolLoading(true);
    try { setHolidays(await leaveHook.getHolidays()); }
    catch (err) { console.error(err); }
    finally { setHolLoading(false); }
  }, []);

  const handleSaveLeaveType = async () => {
    try {
      await leaveHook.saveLeaveType({
        name: ltForm.name,
        code: ltForm.code.toUpperCase(),
        days_per_year: parseInt(ltForm.days_per_year),
        is_paid: ltForm.is_paid,
        carry_forward: ltForm.carry_forward,
        max_carry_forward: parseInt(ltForm.max_carry_forward) || 0,
        requires_document: ltForm.requires_document,
        applicable_gender: ltForm.applicable_gender,
        min_days: parseFloat(ltForm.min_days) || 0.5,
        max_days: ltForm.max_days ? parseInt(ltForm.max_days) : undefined,
      }, ltModal.editing?.id);
      toast.success(ltModal.editing ? 'Leave type updated' : 'Leave type added');
      setLtModal({ open: false });
      fetchLeaveTypes();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleSaveHoliday = async () => {
    if (!holForm.name || !holForm.date) { toast.error('Name and date are required'); return; }
    try {
      await leaveHook.saveHoliday({
        name: holForm.name,
        date: format(holForm.date, 'yyyy-MM-dd'),
        type: holForm.type,
      }, holModal.editing?.id);
      toast.success(holModal.editing ? 'Holiday updated' : 'Holiday added');
      setHolModal({ open: false });
      fetchHolidays();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDeleteHoliday = async (id: string) => {
    try { await leaveHook.deleteHoliday(id); toast.success('Holiday deleted'); fetchHolidays(); }
    catch (err: any) { toast.error(err.message); }
  };

  const handleBulkImportHolidays = async () => {
    try {
      for (const h of INDIA_HOLIDAYS_2026) {
        await leaveHook.saveHoliday(h);
      }
      toast.success(`${INDIA_HOLIDAYS_2026.length} holidays imported`);
      fetchHolidays();
    } catch (err: any) { toast.error(err.message); }
  };

  const exportCSV = () => {
    const headers = ['Employee', 'Leave Type', 'From', 'To', 'Days', 'Status', 'Applied On', 'Actioned By'];
    const rows = allRequests.map(r => [
      (r as any).employee ? `${(r as any).employee.first_name} ${(r as any).employee.last_name}` : '—',
      (r as any).leave_type?.name || '—', r.from_date, r.to_date, r.days_requested, r.status,
      r.applied_on ? format(parseISO(r.applied_on), 'dd MMM yyyy') : '—',
      (r as any).actioned_by_employee ? `${(r as any).actioned_by_employee.first_name} ${(r as any).actioned_by_employee.last_name}` : '—',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'leave-requests.csv'; a.click();
  };

  // Calendar helpers
  const calStart = startOfMonth(calMonth);
  const calEnd = endOfMonth(calMonth);
  const calDays = eachDayOfInterval({ start: calStart, end: calEnd });
  const calStartDay = (getDay(calStart) + 6) % 7;

  function getLeavesForDate(dateStr: string) {
    return calLeaves.filter(l => {
      return l.from_date <= dateStr && l.to_date >= dateStr;
    });
  }

  const filteredAll = allRequests.filter(r => {
    if (!allSearch) return true;
    const emp = (r as any).employee;
    const name = emp ? `${emp.first_name} ${emp.last_name}`.toLowerCase() : '';
    return name.includes(allSearch.toLowerCase());
  });

  return (
    <Tabs defaultValue="pending" onValueChange={(v) => {
      if (v === 'all') fetchAll();
      if (v === 'calendar') fetchCalendar();
      if (v === 'types') fetchLeaveTypes();
      if (v === 'holidays') fetchHolidays();
    }}>
      <TabsList className="mb-4">
        <TabsTrigger value="pending">Pending{pendingRequests.length > 0 && ` (${pendingRequests.length})`}</TabsTrigger>
        <TabsTrigger value="all">All Requests</TabsTrigger>
        <TabsTrigger value="calendar">Team Calendar</TabsTrigger>
        <TabsTrigger value="types">Leave Types</TabsTrigger>
        <TabsTrigger value="holidays">Holidays</TabsTrigger>
      </TabsList>

      {/* TAB 1: PENDING */}
      <TabsContent value="pending" className="space-y-4">
        {pendingLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : pendingRequests.length === 0 ? (
          <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">🎉 No pending leave requests!</CardContent></Card>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{pendingRequests.length} leave request{pendingRequests.length > 1 ? 's' : ''} pending approval</p>
            <div className="space-y-3">
              {pendingRequests.map((req) => {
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
                          <Badge variant="secondary" className="mr-2 text-xs">{lt?.code || '—'}</Badge>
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
          </>
        )}

        {/* Reject modal */}
        <Dialog open={!!rejectModal} onOpenChange={() => setRejectModal(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Reject Leave Request</DialogTitle></DialogHeader>
            <div>
              <Label>Reason for rejection *</Label>
              <Textarea
                value={rejectModal?.note || ''}
                onChange={(e) => setRejectModal(r => r ? { ...r, note: e.target.value } : null)}
                placeholder="Enter reason..."
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject}>Confirm Rejection</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>

      {/* TAB 2: ALL REQUESTS */}
      <TabsContent value="all" className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">All Leave Requests</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search employee..." value={allSearch} onChange={(e) => setAllSearch(e.target.value)} className="pl-9 w-48" />
              </div>
              <Select value={allStatusFilter} onValueChange={(v) => { setAllStatusFilter(v); }}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['all', 'pending', 'approved', 'rejected', 'cancelled', 'withdrawn'].map(s => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchAll}><Search className="mr-1 h-3.5 w-3.5" /> Load</Button>
              <Button variant="outline" size="sm" onClick={exportCSV} disabled={allRequests.length === 0}>
                <Download className="mr-1 h-3.5 w-3.5" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {allLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : filteredAll.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No requests found. Click "Load" to fetch.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applied</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAll.map(r => {
                    const emp = (r as any).employee;
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{emp ? `${emp.first_name} ${emp.last_name}` : '—'}</TableCell>
                        <TableCell>{(r as any).leave_type?.name || '—'}</TableCell>
                        <TableCell>{format(parseISO(r.from_date), 'dd MMM')}</TableCell>
                        <TableCell>{format(parseISO(r.to_date), 'dd MMM')}</TableCell>
                        <TableCell>{r.days_requested}</TableCell>
                        <TableCell><LeaveStatusBadge status={r.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{r.applied_on ? format(parseISO(r.applied_on), 'dd MMM') : '—'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 3: TEAM CALENDAR */}
      <TabsContent value="calendar" className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Team Leave Calendar</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setCalMonth(subMonths(calMonth, 1))}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-sm font-medium min-w-[120px] text-center">{format(calMonth, 'MMMM yyyy')}</span>
              <Button variant="ghost" size="icon" onClick={() => setCalMonth(addMonths(calMonth, 1))}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            {calLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : (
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
                        {dayLeaves.length > 2 && (
                          <span className="text-[10px] text-muted-foreground">+{dayLeaves.length - 2} more</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 4: LEAVE TYPES */}
      <TabsContent value="types" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Leave Types</h3>
          <Button onClick={() => {
            setLtModal({ open: true });
            setLtForm({ name: '', code: '', days_per_year: '12', is_paid: true, carry_forward: false, max_carry_forward: '0', requires_document: false, applicable_gender: 'all', min_days: '0.5', max_days: '' });
          }}>
            <Plus className="mr-1 h-4 w-4" /> Add Type
          </Button>
        </div>
        <Card>
          <CardContent className="pt-4">
            {ltLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Days/Year</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Carry Forward</TableHead>
                    <TableHead>Applies To</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaveTypes.map(lt => (
                    <TableRow key={lt.id}>
                      <TableCell className="font-medium">{lt.name}</TableCell>
                      <TableCell><Badge variant="secondary" className="text-xs">{lt.code}</Badge></TableCell>
                      <TableCell>{lt.days_per_year}</TableCell>
                      <TableCell>{lt.is_paid ? '✅' : '❌'}</TableCell>
                      <TableCell>{lt.carry_forward ? `Yes (max ${lt.max_carry_forward})` : 'No'}</TableCell>
                      <TableCell className="capitalize">{lt.applicable_gender}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => {
                          setLtModal({ open: true, editing: lt });
                          setLtForm({
                            name: lt.name, code: lt.code, days_per_year: String(lt.days_per_year),
                            is_paid: lt.is_paid, carry_forward: lt.carry_forward,
                            max_carry_forward: String(lt.max_carry_forward), requires_document: lt.requires_document,
                            applicable_gender: lt.applicable_gender, min_days: String(lt.min_days),
                            max_days: lt.max_days ? String(lt.max_days) : '',
                          });
                        }}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Dialog open={ltModal.open} onOpenChange={(o) => !o && setLtModal({ open: false })}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{ltModal.editing ? 'Edit Leave Type' : 'Add Leave Type'}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Name *</Label><Input value={ltForm.name} onChange={e => setLtForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div><Label>Code *</Label><Input value={ltForm.code} onChange={e => setLtForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} /></div>
              </div>
              <div><Label>Days per Year *</Label><Input type="number" value={ltForm.days_per_year} onChange={e => setLtForm(f => ({ ...f, days_per_year: e.target.value }))} /></div>
              <div className="flex items-center justify-between"><Label>Is Paid</Label><Switch checked={ltForm.is_paid} onCheckedChange={v => setLtForm(f => ({ ...f, is_paid: v }))} /></div>
              <div className="flex items-center justify-between"><Label>Carry Forward</Label><Switch checked={ltForm.carry_forward} onCheckedChange={v => setLtForm(f => ({ ...f, carry_forward: v }))} /></div>
              {ltForm.carry_forward && (
                <div><Label>Max Carry Forward Days</Label><Input type="number" value={ltForm.max_carry_forward} onChange={e => setLtForm(f => ({ ...f, max_carry_forward: e.target.value }))} /></div>
              )}
              <div className="flex items-center justify-between"><Label>Requires Document</Label><Switch checked={ltForm.requires_document} onCheckedChange={v => setLtForm(f => ({ ...f, requires_document: v }))} /></div>
              <div>
                <Label>Applicable Gender</Label>
                <Select value={ltForm.applicable_gender} onValueChange={v => setLtForm(f => ({ ...f, applicable_gender: v as any }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Min Days</Label><Input type="number" step="0.5" value={ltForm.min_days} onChange={e => setLtForm(f => ({ ...f, min_days: e.target.value }))} /></div>
                <div><Label>Max Days</Label><Input type="number" value={ltForm.max_days} onChange={e => setLtForm(f => ({ ...f, max_days: e.target.value }))} placeholder="No limit" /></div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLtModal({ open: false })}>Cancel</Button>
              <Button onClick={handleSaveLeaveType} disabled={!ltForm.name || !ltForm.code}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>

      {/* TAB 5: HOLIDAYS */}
      <TabsContent value="holidays" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Holidays</h3>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleBulkImportHolidays}>
              Import India 2026 Holidays
            </Button>
            <Button onClick={() => {
              setHolModal({ open: true });
              setHolForm({ name: '', date: undefined, type: 'national' });
            }}>
              <Plus className="mr-1 h-4 w-4" /> Add Holiday
            </Button>
          </div>
        </div>
        <Card>
          <CardContent className="pt-4">
            {holLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : holidays.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No holidays configured.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Day</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holidays.map(h => (
                    <TableRow key={h.id}>
                      <TableCell className="font-medium">{h.name}</TableCell>
                      <TableCell>{format(parseISO(h.date), 'dd MMM yyyy')}</TableCell>
                      <TableCell>{format(parseISO(h.date), 'EEEE')}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs capitalize">{h.type}</Badge></TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => {
                            setHolModal({ open: true, editing: h });
                            setHolForm({ name: h.name, date: parseISO(h.date), type: h.type });
                          }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteHoliday(h.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Dialog open={holModal.open} onOpenChange={(o) => !o && setHolModal({ open: false })}>
          <DialogContent>
            <DialogHeader><DialogTitle>{holModal.editing ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Name *</Label><Input value={holForm.name} onChange={e => setHolForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div>
                <Label>Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !holForm.date && 'text-muted-foreground')}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {holForm.date ? format(holForm.date, 'PPP') : 'Pick date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={holForm.date} onSelect={(d) => setHolForm(f => ({ ...f, date: d }))} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>Type</Label>
                <Select value={holForm.type} onValueChange={v => setHolForm(f => ({ ...f, type: v as Holiday['type'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="national">National</SelectItem>
                    <SelectItem value="regional">Regional</SelectItem>
                    <SelectItem value="optional">Optional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setHolModal({ open: false })}>Cancel</Button>
              <Button onClick={handleSaveHoliday} disabled={!holForm.name || !holForm.date}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>
    </Tabs>
  );
};

export default HRLeaveView;
