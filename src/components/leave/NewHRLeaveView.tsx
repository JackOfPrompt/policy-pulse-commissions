import React, { useState, useEffect, useCallback } from 'react';
import {
  format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  subMonths, addMonths, isToday, isWeekend,
} from 'date-fns';
import {
  Search, Download, Plus, Pencil, Trash2, ChevronLeft, ChevronRight,
  Loader2, Check, X as XIcon, CheckCircle, Info,
} from 'lucide-react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import LeaveRequestCard from './LeaveRequestCard';
import LeaveStatusBadge from '@/components/shared/LeaveStatusBadge';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveRequest, LeaveType, Holiday, Department } from '@/types';

const NewHRLeaveView: React.FC = () => {
  const { org } = useAuth();
  const leaveHook = useLeave();
  const orgId = org?.id || '';

  // === PENDING TAB ===
  const [pendingRequests, setPendingRequests] = useState<LeaveRequest[]>([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // === ALL REQUESTS TAB ===
  const [allRequests, setAllRequests] = useState<LeaveRequest[]>([]);
  const [allLoading, setAllLoading] = useState(false);
  const [allFilters, setAllFilters] = useState({ search: '', status: '', leaveTypeId: '', dateFrom: '', dateTo: '' });
  const [allPage, setAllPage] = useState(0);
  const PAGE_SIZE = 20;

  // === TEAM CALENDAR TAB ===
  const [calMonth, setCalMonth] = useState(new Date());
  const [calLeaves, setCalLeaves] = useState<any[]>([]);
  const [calLoading, setCalLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // === LEAVE TYPES TAB ===
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [ltLoading, setLtLoading] = useState(false);
  const [ltModal, setLtModal] = useState<{ open: boolean; editing?: LeaveType }>({ open: false });
  const [ltForm, setLtForm] = useState({
    name: '', code: '', days_per_year: 12, is_paid: true, carry_forward: false,
    max_carry_forward: 0, requires_document: false, applicable_gender: 'all' as 'all' | 'male' | 'female',
    min_days: 0.5, max_days: null as number | null,
  });
  const [ltSaving, setLtSaving] = useState(false);

  // === SETTINGS TAB ===
  const [settings, setSettings] = useState<any>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  // === DEPARTMENTS for filters ===
  const [departments, setDepartments] = useState<Department[]>([]);

  // ──── FETCH PENDING ────
  const fetchPending = useCallback(async () => {
    setPendingLoading(true);
    try {
      const data = await leaveHook.getLeaveRequests({ status: 'pending' });
      setPendingRequests(data);
      setPendingCount(data.length);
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

  const handleReject = async (id: string, note: string) => {
    try {
      await leaveHook.rejectLeave(id, note);
      toast.success('Leave rejected');
      fetchPending();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleBulkApprove = async () => {
    let success = 0, fail = 0;
    for (const id of selectedIds) {
      try { await leaveHook.approveLeave(id); success++; }
      catch { fail++; }
    }
    if (success) toast.success(`${success} request(s) approved`);
    if (fail) toast.error(`${fail} request(s) failed`);
    setSelectedIds([]);
    fetchPending();
  };

  // ──── FETCH ALL ────
  const fetchAll = useCallback(async () => {
    setAllLoading(true);
    try {
      const data = await leaveHook.getLeaveRequests({
        status: allFilters.status || undefined,
        fromDate: allFilters.dateFrom || undefined,
        toDate: allFilters.dateTo || undefined,
      });
      setAllRequests(data);
    } catch (err) { console.error(err); }
    finally { setAllLoading(false); }
  }, [allFilters.status, allFilters.dateFrom, allFilters.dateTo]);

  const filteredAll = allRequests.filter(r => {
    if (allFilters.search) {
      const emp = (r as any).employee;
      const name = emp ? `${emp.first_name} ${emp.last_name} ${emp.employee_code}`.toLowerCase() : '';
      if (!name.includes(allFilters.search.toLowerCase())) return false;
    }
    if (allFilters.leaveTypeId && r.leave_type_id !== allFilters.leaveTypeId) return false;
    return true;
  });

  const pagedAll = filteredAll.slice(allPage * PAGE_SIZE, (allPage + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filteredAll.length / PAGE_SIZE);

  const exportCSV = () => {
    const headers = ['Employee Code', 'Employee Name', 'Leave Type', 'From', 'To', 'Days', 'Applied On', 'Status', 'Actioned By', 'Rejection Note'];
    const rows = filteredAll.map(r => {
      const emp = (r as any).employee;
      const act = (r as any).actioned_by_employee;
      return [
        emp?.employee_code || '', `${emp?.first_name || ''} ${emp?.last_name || ''}`,
        (r as any).leave_type?.name || '', r.from_date, r.to_date, r.days_requested,
        r.applied_on ? format(parseISO(r.applied_on), 'dd MMM yyyy') : '',
        r.status, act ? `${act.first_name} ${act.last_name}` : '', r.rejection_note || '',
      ];
    });
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `leave-requests-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  // ──── TEAM CALENDAR ────
  const fetchCalendar = useCallback(async () => {
    if (!orgId) return;
    setCalLoading(true);
    try {
      const start = format(startOfMonth(calMonth), 'yyyy-MM-dd');
      const end = format(endOfMonth(calMonth), 'yyyy-MM-dd');
      const { data } = await supabase
        .from('leave_requests')
        .select('id, from_date, to_date, employee:employees!employee_id(first_name, last_name, profile_photo_url), leave_type:leave_types(code)')
        .eq('org_id', orgId)
        .eq('status', 'approved')
        .lte('from_date', end)
        .gte('to_date', start);
      setCalLeaves(data || []);
    } catch (err) { console.error(err); }
    finally { setCalLoading(false); }
  }, [orgId, calMonth]);

  // Build calendar map
  const calendarMap = new Map<string, Array<{ name: string; leaveCode: string; requestId: string }>>();
  calLeaves.forEach((l: any) => {
    const days = eachDayOfInterval({ start: parseISO(l.from_date), end: parseISO(l.to_date) });
    days.forEach(day => {
      const key = format(day, 'yyyy-MM-dd');
      const existing = calendarMap.get(key) || [];
      existing.push({
        name: `${l.employee?.first_name || ''} ${l.employee?.last_name || ''}`,
        leaveCode: l.leave_type?.code || '',
        requestId: l.id,
      });
      calendarMap.set(key, existing);
    });
  });

  const calStart = startOfMonth(calMonth);
  const calEnd = endOfMonth(calMonth);
  const calDays = eachDayOfInterval({ start: calStart, end: calEnd });
  const calStartDay = (getDay(calStart) + 6) % 7;

  const uniqueEmployeesOnLeave = new Set(calLeaves.map((l: any) => l.employee?.first_name));
  const daysWithLeave = new Set([...calendarMap.keys()]);

  // ──── LEAVE TYPES ────
  const fetchLeaveTypes = useCallback(async () => {
    setLtLoading(true);
    try { setLeaveTypes(await leaveHook.getLeaveTypes()); }
    catch (err) { console.error(err); }
    finally { setLtLoading(false); }
  }, []);

  const openLtModal = (lt?: LeaveType) => {
    if (lt) {
      setLtForm({
        name: lt.name, code: lt.code, days_per_year: lt.days_per_year, is_paid: lt.is_paid,
        carry_forward: lt.carry_forward, max_carry_forward: lt.max_carry_forward,
        requires_document: lt.requires_document, applicable_gender: lt.applicable_gender,
        min_days: lt.min_days, max_days: lt.max_days ?? null,
      });
    } else {
      setLtForm({ name: '', code: '', days_per_year: 12, is_paid: true, carry_forward: false, max_carry_forward: 0, requires_document: false, applicable_gender: 'all', min_days: 0.5, max_days: null });
    }
    setLtModal({ open: true, editing: lt });
  };

  const handleSaveLeaveType = async () => {
    setLtSaving(true);
    try {
      if (ltModal.editing) {
        await leaveHook.saveLeaveType({
          name: ltForm.name, code: ltForm.code.toUpperCase(), days_per_year: ltForm.days_per_year,
          is_paid: ltForm.is_paid, carry_forward: ltForm.carry_forward, max_carry_forward: ltForm.max_carry_forward,
          requires_document: ltForm.requires_document, applicable_gender: ltForm.applicable_gender,
          min_days: ltForm.min_days, max_days: ltForm.max_days ?? undefined,
        }, ltModal.editing.id);
        toast.success('Leave type updated');
      } else {
        // Create
        const { data: newType, error } = await supabase
          .from('leave_types')
          .insert({
            org_id: orgId, name: ltForm.name.trim(), code: ltForm.code.toUpperCase().trim(),
            days_per_year: ltForm.days_per_year, is_paid: ltForm.is_paid, carry_forward: ltForm.carry_forward,
            max_carry_forward: ltForm.carry_forward ? ltForm.max_carry_forward : 0,
            requires_document: ltForm.requires_document, applicable_gender: ltForm.applicable_gender,
            min_days: ltForm.min_days, max_days: ltForm.max_days,
          })
          .select().single();

        if (error) throw error;

        // Seed balances for active employees
        const { data: employees } = await supabase
          .from('employees').select('id').eq('org_id', orgId).eq('employment_status', 'active');
        if (employees?.length && newType) {
          const year = new Date().getFullYear();
          const { error: balErr } = await supabase.from('leave_balances').insert(
            employees.map(e => ({
              org_id: orgId, employee_id: e.id, leave_type_id: newType.id,
              year, allocated: ltForm.days_per_year, used: 0, carried_forward: 0,
            }))
          );
          if (balErr) toast.warning('Leave type created but balance seeding failed.');
          else toast.success(`Leave type created. Balances seeded for ${employees.length} employees.`);
        } else {
          toast.success('Leave type created');
        }
      }
      setLtModal({ open: false });
      fetchLeaveTypes();
    } catch (err: any) { toast.error(err.message); }
    finally { setLtSaving(false); }
  };

  const handleDeleteLeaveType = async (lt: LeaveType) => {
    const { count } = await supabase
      .from('leave_requests').select('*', { count: 'exact', head: true })
      .eq('leave_type_id', lt.id).eq('org_id', orgId);
    if (count && count > 0) {
      toast.error(`Cannot delete "${lt.name}" — ${count} request(s) exist.`);
      return;
    }
    await supabase.from('leave_balances').delete().eq('leave_type_id', lt.id).eq('org_id', orgId);
    const { error } = await supabase.from('leave_types').delete().eq('id', lt.id).eq('org_id', orgId);
    if (error) toast.error(error.message);
    else { toast.success(`"${lt.name}" deleted`); fetchLeaveTypes(); }
  };

  // ──── SETTINGS ────
  const fetchSettings = useCallback(async () => {
    if (!orgId) return;
    setSettingsLoading(true);
    const { data } = await supabase.from('org_settings').select('*').eq('org_id', orgId).single();
    setSettings(data);
    setSettingsLoading(false);
  }, [orgId]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSettingsSaving(true);
    const { error } = await supabase.from('org_settings').update({
      sandwich_rule_enabled: settings.sandwich_rule_enabled,
      comp_off_enabled: settings.comp_off_enabled,
    }).eq('org_id', orgId);
    if (error) toast.error(error.message);
    else toast.success('Leave settings saved');
    setSettingsSaving(false);
  };

  return (
    <Tabs defaultValue="pending" onValueChange={(v) => {
      if (v === 'all') fetchAll();
      if (v === 'calendar') fetchCalendar();
      if (v === 'types') fetchLeaveTypes();
      if (v === 'settings') fetchSettings();
    }}>
      <TabsList className="mb-4">
        <TabsTrigger value="pending">
          Pending Approvals
          {pendingCount > 0 && (
            <Badge className="ml-2 bg-destructive text-destructive-foreground text-[10px] px-1.5">{pendingCount}</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="all">All Requests</TabsTrigger>
        <TabsTrigger value="calendar">Team Calendar</TabsTrigger>
        <TabsTrigger value="types">Leave Types</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>

      {/* ── TAB 1: PENDING ── */}
      <TabsContent value="pending" className="space-y-4">
        {/* Bulk toolbar */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <span className="text-sm font-medium">{selectedIds.length} selected</span>
            <Button size="sm" onClick={handleBulkApprove}>
              <Check className="mr-1 h-3.5 w-3.5" /> Approve All Selected
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>Clear</Button>
          </div>
        )}

        {pendingLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : pendingRequests.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-12">
              <CheckCircle className="h-10 w-10 text-success mb-3" />
              <p className="text-sm font-medium text-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground">No pending leave requests.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map(req => (
              <LeaveRequestCard
                key={req.id}
                request={req}
                viewMode="hr"
                onApprove={handleApprove}
                onReject={handleReject}
                isSelected={selectedIds.includes(req.id)}
                onSelectToggle={() => {
                  setSelectedIds(prev =>
                    prev.includes(req.id) ? prev.filter(id => id !== req.id) : [...prev, req.id]
                  );
                }}
              />
            ))}
          </div>
        )}
      </TabsContent>

      {/* ── TAB 2: ALL REQUESTS ── */}
      <TabsContent value="all" className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">All Leave Requests</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search employee..." value={allFilters.search}
                  onChange={e => setAllFilters(f => ({ ...f, search: e.target.value }))} className="pl-9 w-48" />
              </div>
              <Select value={allFilters.status} onValueChange={v => setAllFilters(f => ({ ...f, status: v === 'all' ? '' : v }))}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  {['all', 'pending', 'approved', 'rejected', 'cancelled', 'withdrawn'].map(s => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchAll}><Search className="mr-1 h-3.5 w-3.5" /> Load</Button>
              <Button variant="outline" size="sm" onClick={exportCSV} disabled={filteredAll.length === 0}>
                <Download className="mr-1 h-3.5 w-3.5" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {allLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : pagedAll.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No requests found. Click "Load" to fetch.</p>
            ) : (
              <>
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
                    {pagedAll.map(r => {
                      const emp = (r as any).employee;
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{emp ? `${emp.first_name} ${emp.last_name}` : '—'}</TableCell>
                          <TableCell>{(r as any).leave_type?.name || '—'}</TableCell>
                          <TableCell>{format(parseISO(r.from_date), 'dd MMM')}</TableCell>
                          <TableCell>{format(parseISO(r.to_date), 'dd MMM')}</TableCell>
                          <TableCell>{r.days_requested}</TableCell>
                          <TableCell><LeaveStatusBadge status={r.status} /></TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {r.applied_on ? format(parseISO(r.applied_on), 'dd MMM') : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Showing {allPage * PAGE_SIZE + 1}–{Math.min((allPage + 1) * PAGE_SIZE, filteredAll.length)} of {filteredAll.length} requests</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" disabled={allPage === 0} onClick={() => setAllPage(p => p - 1)}>Prev</Button>
                    <Button variant="ghost" size="sm" disabled={allPage >= totalPages - 1} onClick={() => setAllPage(p => p + 1)}>Next</Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── TAB 3: TEAM CALENDAR ── */}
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
              <>
                <div className="grid grid-cols-7 gap-px rounded-lg border border-border overflow-hidden bg-border">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                    <div key={d} className="bg-muted py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
                  ))}
                  {Array.from({ length: calStartDay }).map((_, i) => (
                    <div key={`e-${i}`} className="bg-card h-24" />
                  ))}
                  {calDays.map(day => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const entries = calendarMap.get(dateStr) || [];
                    const weekend = isWeekend(day);
                    const today = isToday(day);
                    return (
                      <div
                        key={dateStr}
                        onClick={() => entries.length > 0 && setSelectedDay(dateStr)}
                        className={cn(
                          'bg-card h-24 p-1 overflow-hidden cursor-pointer hover:bg-accent/30 transition-colors',
                          weekend && 'bg-muted/50',
                          today && 'ring-2 ring-primary ring-inset',
                        )}
                      >
                        <span className={cn('text-xs font-medium', today ? 'text-primary' : 'text-muted-foreground')}>{format(day, 'd')}</span>
                        <div className="mt-0.5 space-y-0.5">
                          {entries.slice(0, 3).map((entry, i) => (
                            <div key={i} className="flex items-center gap-1 text-[10px]">
                              <Avatar className="h-4 w-4">
                                <AvatarFallback className="text-[8px] bg-primary/10 text-primary">{entry.name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="truncate max-w-[50px] text-foreground">{entry.name.split(' ')[0]}</span>
                              <Badge variant="secondary" className="text-[8px] px-1 py-0">{entry.leaveCode}</Badge>
                            </div>
                          ))}
                          {entries.length > 3 && (
                            <span className="text-[10px] text-muted-foreground">+{entries.length - 3} more</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  This month: {uniqueEmployeesOnLeave.size} employees on leave across {daysWithLeave.size} days
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Day detail sheet */}
        <Sheet open={!!selectedDay} onOpenChange={() => setSelectedDay(null)}>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>
                Leave on {selectedDay ? format(parseISO(selectedDay), 'EEE, dd MMM yyyy') : ''}
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-3">
              {(calendarMap.get(selectedDay || '') || []).map((entry, i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">{entry.name[0]}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground">{entry.name}</span>
                  <Badge className="bg-primary text-primary-foreground text-[10px]">{entry.leaveCode}</Badge>
                </div>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </TabsContent>

      {/* ── TAB 4: LEAVE TYPES ── */}
      <TabsContent value="types" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Leave Types</h3>
          <Button onClick={() => openLtModal()}>
            <Plus className="mr-1 h-4 w-4" /> Add Leave Type
          </Button>
        </div>
        {ltLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Days/Year</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Carry Forward</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaveTypes.map(lt => (
                    <TableRow key={lt.id}>
                      <TableCell className="font-medium">{lt.name}</TableCell>
                      <TableCell><Badge className="bg-primary text-primary-foreground text-[10px]">{lt.code}</Badge></TableCell>
                      <TableCell>{lt.days_per_year}</TableCell>
                      <TableCell>{lt.is_paid ? '✓' : '—'}</TableCell>
                      <TableCell>{lt.carry_forward ? `Yes (max ${lt.max_carry_forward})` : '—'}</TableCell>
                      <TableCell className="capitalize">{lt.applicable_gender}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openLtModal(lt)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteLeaveType(lt)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Leave type modal */}
        <Dialog open={ltModal.open} onOpenChange={(o) => !o && setLtModal({ open: false })}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{ltModal.editing ? 'Edit Leave Type' : 'Add Leave Type'}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <Label>Name *</Label>
                  <Input value={ltForm.name} onChange={e => setLtForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <Label>Code *</Label>
                  <div className="flex items-center gap-2">
                    <Input value={ltForm.code} maxLength={5} onChange={e => setLtForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
                    {ltForm.code && <Badge className="bg-primary text-primary-foreground">{ltForm.code}</Badge>}
                  </div>
                </div>
                <div>
                  <Label>Days Per Year *</Label>
                  <Input type="number" min={0} value={ltForm.days_per_year} onChange={e => setLtForm(f => ({ ...f, days_per_year: +e.target.value }))} />
                </div>
                <div>
                  <Label>Min Days</Label>
                  <Input type="number" min={0.5} step={0.5} value={ltForm.min_days} onChange={e => setLtForm(f => ({ ...f, min_days: +e.target.value }))} />
                </div>
                <div>
                  <Label>Max Days (optional)</Label>
                  <Input type="number" min={0} value={ltForm.max_days ?? ''} onChange={e => setLtForm(f => ({ ...f, max_days: e.target.value ? +e.target.value : null }))} />
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Paid</Label>
                  <Switch checked={ltForm.is_paid} onCheckedChange={v => setLtForm(f => ({ ...f, is_paid: v }))} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Carry Forward</Label>
                  <Switch checked={ltForm.carry_forward} onCheckedChange={v => setLtForm(f => ({ ...f, carry_forward: v }))} />
                </div>
                {ltForm.carry_forward && (
                  <div>
                    <Label>Max Carry Forward Days</Label>
                    <Input type="number" min={0} value={ltForm.max_carry_forward} onChange={e => setLtForm(f => ({ ...f, max_carry_forward: +e.target.value }))} />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <Label>Requires Document</Label>
                  <Switch checked={ltForm.requires_document} onCheckedChange={v => setLtForm(f => ({ ...f, requires_document: v }))} />
                </div>
                <div>
                  <Label>Applicable Gender</Label>
                  <RadioGroup value={ltForm.applicable_gender} onValueChange={v => setLtForm(f => ({ ...f, applicable_gender: v as any }))} className="mt-1">
                    {['all', 'male', 'female'].map(g => (
                      <div key={g} className="flex items-center gap-2">
                        <RadioGroupItem value={g} id={`g-${g}`} />
                        <Label htmlFor={`g-${g}`} className="capitalize">{g}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLtModal({ open: false })}>Cancel</Button>
              <Button onClick={handleSaveLeaveType} disabled={ltSaving || !ltForm.name || !ltForm.code}>
                {ltSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {ltModal.editing ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>

      {/* ── TAB 5: SETTINGS ── */}
      <TabsContent value="settings" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Leave Policy Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {settingsLoading || !settings ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Sandwich Rule</Label>
                    <p className="text-xs text-muted-foreground">Weekend/holidays between leave days are counted as leave.</p>
                  </div>
                  <Switch
                    checked={settings.sandwich_rule_enabled}
                    onCheckedChange={v => setSettings((s: any) => ({ ...s, sandwich_rule_enabled: v }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Comp Off</Label>
                    <p className="text-xs text-muted-foreground">Employees can claim compensatory off for working on holidays/weekends.</p>
                  </div>
                  <Switch
                    checked={settings.comp_off_enabled}
                    onCheckedChange={v => setSettings((s: any) => ({ ...s, comp_off_enabled: v }))}
                  />
                </div>
                <Button onClick={handleSaveSettings} disabled={settingsSaving}>
                  {settingsSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Settings
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};

export default NewHRLeaveView;
