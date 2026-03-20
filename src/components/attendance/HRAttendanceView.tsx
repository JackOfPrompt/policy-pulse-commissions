import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import PunchCard from './PunchCard';
import { Users, Clock, AlertTriangle, CalendarDays, MapPin, Download, Search, Pencil, Trash2, Plus, LocateFixed } from 'lucide-react';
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Loader2 } from 'lucide-react';
import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn, formatHours, getAttendanceColor } from '@/lib/utils';
import { toast } from 'sonner';
import type { AttendanceLog, AttendanceLocation } from '@/types';

const HRAttendanceView: React.FC = () => {
  const { org } = useAuth();
  const attendance = useAttendance();

  // Today tab state
  const [todayLogs, setTodayLogs] = useState<AttendanceLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Monthly tab state
  const [monthYear, setMonthYear] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear() });
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  // Regularize state
  const [regSearch, setRegSearch] = useState('');
  const [regDate, setRegDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [regLogs, setRegLogs] = useState<AttendanceLog[]>([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regModal, setRegModal] = useState<AttendanceLog | null>(null);
  const [regForm, setRegForm] = useState({ status: 'present', punch_in_time: '', punch_out_time: '', notes: '' });

  // Locations state
  const [locations, setLocations] = useState<AttendanceLocation[]>([]);
  const [locLoading, setLocLoading] = useState(false);
  const [locModal, setLocModal] = useState<{ open: boolean; editing?: AttendanceLocation }>({ open: false });
  const [locForm, setLocForm] = useState({ name: '', latitude: '', longitude: '', radius_meters: '100', is_active: true });

  // Fetch today's data
  const fetchToday = useCallback(async () => {
    setLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const logs = await attendance.getDailyReport(today);
      setTodayLogs(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchToday(); }, [fetchToday]);

  // Today summary counts
  const todayCounts = {
    present: todayLogs.filter(l => l.status === 'present').length,
    late: todayLogs.filter(l => l.status === 'late').length,
    absent: todayLogs.filter(l => l.status === 'absent').length,
    on_leave: todayLogs.filter(l => l.status === 'on_leave').length,
  };

  const filteredTodayLogs = todayLogs.filter(l => {
    const emp = (l as any).employee;
    const name = emp ? `${emp.first_name} ${emp.last_name}`.toLowerCase() : '';
    const matchesSearch = !searchQuery || name.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Monthly report
  const fetchMonthly = useCallback(async () => {
    if (!org?.id) return;
    setMonthlyLoading(true);
    try {
      const { data: employees } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_code, department:departments(name)')
        .eq('org_id', org.id)
        .eq('employment_status', 'active');

      if (!employees) return;

      const results = await Promise.all(
        employees.map(async (emp: any) => {
          const logs = await attendance.getMonthlyLogs(emp.id, monthYear.month, monthYear.year);
          const summary = attendance.calculateSummary(logs as AttendanceLog[], 22);
          return {
            ...summary,
            employee_code: emp.employee_code,
            name: `${emp.first_name} ${emp.last_name}`,
            department: emp.department?.name || '—',
          };
        })
      );
      setMonthlyData(results);
    } catch (err) {
      console.error(err);
    } finally {
      setMonthlyLoading(false);
    }
  }, [org?.id, monthYear]);

  // Regularize search
  const fetchRegLogs = useCallback(async () => {
    if (!org?.id || !regDate) return;
    setRegLoading(true);
    try {
      const { data, error } = await supabase
        .from('attendance_logs')
        .select(`*, employee:employees!employee_id(id, first_name, last_name, employee_code)`)
        .eq('org_id', org.id)
        .eq('date', regDate)
        .order('created_at');
      if (error) throw error;
      const filtered = regSearch
        ? (data || []).filter((l: any) => {
            const name = `${l.employee?.first_name} ${l.employee?.last_name}`.toLowerCase();
            return name.includes(regSearch.toLowerCase());
          })
        : data || [];
      setRegLogs(filtered as AttendanceLog[]);
    } catch (err) {
      console.error(err);
    } finally {
      setRegLoading(false);
    }
  }, [org?.id, regDate, regSearch]);

  // Locations
  const fetchLocations = useCallback(async () => {
    setLocLoading(true);
    try {
      const locs = await attendance.getLocations();
      setLocations(locs);
    } catch (err) {
      console.error(err);
    } finally {
      setLocLoading(false);
    }
  }, []);

  const handleRegSave = async () => {
    if (!regModal) return;
    try {
      await attendance.regularizeAttendance(regModal.id, {
        status: regForm.status as AttendanceLog['status'],
        punch_in_time: regForm.punch_in_time || undefined,
        punch_out_time: regForm.punch_out_time || undefined,
        notes: regForm.notes,
      });
      toast.success('Attendance regularized');
      setRegModal(null);
      fetchRegLogs();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleLocSave = async () => {
    try {
      const locData = {
        name: locForm.name,
        latitude: parseFloat(locForm.latitude),
        longitude: parseFloat(locForm.longitude),
        radius_meters: parseInt(locForm.radius_meters),
        is_active: locForm.is_active,
      };
      await attendance.saveLocation(locData, locModal.editing?.id);
      toast.success(locModal.editing ? 'Location updated' : 'Location added');
      setLocModal({ open: false });
      fetchLocations();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleLocDelete = async (id: string) => {
    try {
      await attendance.deleteLocation(id);
      toast.success('Location deleted');
      fetchLocations();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleGetCurrentLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocForm(f => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(7),
          longitude: pos.coords.longitude.toFixed(7),
        }));
      },
      (err) => toast.error(err.message)
    );
  };

  const exportCSV = () => {
    const headers = ['Employee Code', 'Name', 'Department', 'Present', 'Late', 'Absent', 'On Leave', 'Total Hours', 'Attendance %'];
    const rows = monthlyData.map(d => [
      d.employee_code, d.name, d.department, d.present, d.late, d.absent, d.on_leave, d.total_hours, d.attendance_percentage + '%',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${monthYear.year}-${monthYear.month}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Personal Punch Card for HR/Admin */}
      <PunchCard />

      <Tabs defaultValue="today" onValueChange={(v) => {
        if (v === 'monthly') fetchMonthly();
        if (v === 'regularize') fetchRegLogs();
        if (v === 'locations') fetchLocations();
      }}>
      <TabsList className="mb-4">
        <TabsTrigger value="today">Today</TabsTrigger>
        <TabsTrigger value="monthly">Monthly</TabsTrigger>
        <TabsTrigger value="regularize">Regularize</TabsTrigger>
        <TabsTrigger value="locations">Locations</TabsTrigger>
      </TabsList>

      {/* TAB 1: TODAY */}
      <TabsContent value="today" className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Present', value: todayCounts.present, icon: Users, color: 'text-success' },
            { label: 'Late', value: todayCounts.late, icon: Clock, color: 'text-warning' },
            { label: 'Absent', value: todayCounts.absent, icon: AlertTriangle, color: 'text-destructive' },
            { label: 'On Leave', value: todayCounts.on_leave, icon: CalendarDays, color: 'text-purple-500' },
          ].map(m => (
            <Card key={m.label}>
              <CardContent className="flex items-center gap-3 py-4 px-4">
                <m.icon className={cn('h-5 w-5', m.color)} />
                <div>
                  <p className="text-2xl font-bold text-foreground">{m.value}</p>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Today's Attendance</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search employee..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="on_leave">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : filteredTodayLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No attendance records for today.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Punch In</TableHead>
                    <TableHead>Punch Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTodayLogs.map((log) => {
                    const emp = (log as any).employee;
                    return (
                      <TableRow key={log.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                {emp ? `${emp.first_name[0]}${emp.last_name[0]}` : '??'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{emp ? `${emp.first_name} ${emp.last_name}` : '—'}</p>
                              <p className="text-xs text-muted-foreground">{emp?.employee_code}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{log.punch_in_time ? format(new Date(log.punch_in_time), 'hh:mm a') : '—'}</TableCell>
                        <TableCell>{log.punch_out_time ? format(new Date(log.punch_out_time), 'hh:mm a') : '—'}</TableCell>
                        <TableCell>{log.total_hours != null ? formatHours(log.total_hours) : '—'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={cn('text-xs capitalize', getAttendanceColor(log.status))}>
                            {log.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 2: MONTHLY */}
      <TabsContent value="monthly" className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Monthly Report</CardTitle>
            <div className="flex items-center gap-2">
              <Select
                value={String(monthYear.month)}
                onValueChange={(v) => { setMonthYear(m => ({ ...m, month: parseInt(v) })); }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>
                      {format(new Date(2024, i), 'MMMM')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={String(monthYear.year)}
                onValueChange={(v) => { setMonthYear(m => ({ ...m, year: parseInt(v) })); }}
              >
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026].map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchMonthly}>
                <Search className="mr-1 h-3.5 w-3.5" /> Load
              </Button>
              <Button variant="outline" size="sm" onClick={exportCSV} disabled={monthlyData.length === 0}>
                <Download className="mr-1 h-3.5 w-3.5" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {monthlyLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : monthlyData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No data. Click "Load" to generate the report.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                    <TableHead className="text-center">Late</TableHead>
                    <TableHead className="text-center">Absent</TableHead>
                    <TableHead className="text-center">Leave</TableHead>
                    <TableHead className="text-center">Hours</TableHead>
                    <TableHead className="text-center">%</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlyData.map((d, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{d.name}</TableCell>
                      <TableCell className="text-muted-foreground">{d.department}</TableCell>
                      <TableCell className="text-center">{d.present}</TableCell>
                      <TableCell className="text-center">{d.late}</TableCell>
                      <TableCell className="text-center">{d.absent}</TableCell>
                      <TableCell className="text-center">{d.on_leave}</TableCell>
                      <TableCell className="text-center">{d.total_hours}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="secondary"
                          className={cn(
                            'text-xs',
                            d.attendance_percentage >= 90 ? 'bg-emerald-100 text-emerald-700' :
                            d.attendance_percentage >= 75 ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-700'
                          )}
                        >
                          {d.attendance_percentage}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 3: REGULARIZE */}
      <TabsContent value="regularize" className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Regularize Attendance</CardTitle>
            <div className="flex items-center gap-2">
              <Input type="date" value={regDate} onChange={(e) => setRegDate(e.target.value)} className="w-40" />
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search employee..." value={regSearch} onChange={(e) => setRegSearch(e.target.value)} className="pl-9 w-48" />
              </div>
              <Button variant="outline" size="sm" onClick={fetchRegLogs}>Search</Button>
            </div>
          </CardHeader>
          <CardContent>
            {regLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : regLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No records found. Search by date and employee.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Punch In</TableHead>
                    <TableHead>Punch Out</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {regLogs.map((log) => {
                    const emp = (log as any).employee;
                    return (
                      <TableRow key={log.id}>
                        <TableCell>{emp ? `${emp.first_name} ${emp.last_name}` : '—'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Badge variant="secondary" className={cn('text-xs capitalize', getAttendanceColor(log.status))}>
                              {log.status.replace('_', ' ')}
                            </Badge>
                            {log.is_regularized && <Pencil className="h-3 w-3 text-muted-foreground" />}
                          </div>
                        </TableCell>
                        <TableCell>{log.punch_in_time ? format(new Date(log.punch_in_time), 'hh:mm a') : '—'}</TableCell>
                        <TableCell>{log.punch_out_time ? format(new Date(log.punch_out_time), 'hh:mm a') : '—'}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRegModal(log);
                              setRegForm({
                                status: log.status,
                                punch_in_time: log.punch_in_time ? format(new Date(log.punch_in_time), 'HH:mm') : '',
                                punch_out_time: log.punch_out_time ? format(new Date(log.punch_out_time), 'HH:mm') : '',
                                notes: log.notes || '',
                              });
                            }}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Regularize Modal */}
        <Dialog open={!!regModal} onOpenChange={() => setRegModal(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Regularize Attendance</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Status</Label>
                <Select value={regForm.status} onValueChange={(v) => setRegForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['present', 'late', 'absent', 'half_day', 'on_leave'].map(s => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Punch In Time</Label>
                  <Input type="time" value={regForm.punch_in_time} onChange={(e) => setRegForm(f => ({ ...f, punch_in_time: e.target.value }))} />
                </div>
                <div>
                  <Label>Punch Out Time</Label>
                  <Input type="time" value={regForm.punch_out_time} onChange={(e) => setRegForm(f => ({ ...f, punch_out_time: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Reason *</Label>
                <Textarea value={regForm.notes} onChange={(e) => setRegForm(f => ({ ...f, notes: e.target.value }))} placeholder="Reason for regularization..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRegModal(null)}>Cancel</Button>
              <Button onClick={handleRegSave} disabled={!regForm.notes}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>

      {/* TAB 4: LOCATIONS */}
      <TabsContent value="locations" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Office Locations</h3>
          <Button onClick={() => {
            setLocModal({ open: true });
            setLocForm({ name: '', latitude: '', longitude: '', radius_meters: '100', is_active: true });
          }}>
            <Plus className="mr-1 h-4 w-4" /> Add Location
          </Button>
        </div>

        {locLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : locations.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <MapPin className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="mt-2 text-sm text-muted-foreground">No office locations configured.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((loc) => (
              <Card key={loc.id}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-foreground">{loc.name}</h4>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {Number(loc.latitude).toFixed(5)}, {Number(loc.longitude).toFixed(5)}
                      </p>
                      <p className="text-xs text-muted-foreground">{loc.radius_meters}m radius</p>
                    </div>
                    <Badge variant={loc.is_active ? 'default' : 'secondary'} className="text-xs">
                      {loc.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <img
                    src={`https://staticmap.openstreetmap.de/staticmap.php?center=${loc.latitude},${loc.longitude}&zoom=16&size=400x150&markers=${loc.latitude},${loc.longitude},red`}
                    alt={loc.name}
                    className="mt-3 w-full rounded-md border border-border"
                    loading="lazy"
                  />
                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                      setLocModal({ open: true, editing: loc });
                      setLocForm({
                        name: loc.name,
                        latitude: String(loc.latitude),
                        longitude: String(loc.longitude),
                        radius_meters: String(loc.radius_meters),
                        is_active: loc.is_active,
                      });
                    }}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleLocDelete(loc.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Location Modal */}
        <Dialog open={locModal.open} onOpenChange={(o) => !o && setLocModal({ open: false })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{locModal.editing ? 'Edit Location' : 'Add Location'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Location Name *</Label>
                <Input value={locForm.name} onChange={(e) => setLocForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Latitude *</Label>
                  <Input type="number" step="0.0000001" value={locForm.latitude} onChange={(e) => setLocForm(f => ({ ...f, latitude: e.target.value }))} />
                </div>
                <div>
                  <Label>Longitude *</Label>
                  <Input type="number" step="0.0000001" value={locForm.longitude} onChange={(e) => setLocForm(f => ({ ...f, longitude: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Radius (meters) *</Label>
                <Input type="number" value={locForm.radius_meters} onChange={(e) => setLocForm(f => ({ ...f, radius_meters: e.target.value }))} />
              </div>
              <Button variant="outline" size="sm" onClick={handleGetCurrentLocation}>
                <LocateFixed className="mr-1 h-4 w-4" /> Use My Current Location
              </Button>
              {locForm.latitude && locForm.longitude && (
                <img
                  src={`https://staticmap.openstreetmap.de/staticmap.php?center=${locForm.latitude},${locForm.longitude}&zoom=16&size=400x200&markers=${locForm.latitude},${locForm.longitude},red`}
                  alt="Preview"
                  className="w-full rounded-md border border-border"
                />
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLocModal({ open: false })}>Cancel</Button>
              <Button onClick={handleLocSave} disabled={!locForm.name || !locForm.latitude || !locForm.longitude}>
                {locModal.editing ? 'Update' : 'Add'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>
    </Tabs>
    </div>
  );
};

export default HRAttendanceView;
