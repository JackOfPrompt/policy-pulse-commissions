import React, { useState, useEffect, useCallback } from 'react';
import PunchCard from './PunchCard';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths, isToday, isFuture, isWeekend } from 'date-fns';
import { MapPin, Clock, CheckCircle2, AlertTriangle, Loader2, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/context/AuthContext';
import { cn, formatHours, getAttendanceColor, getAttendanceDotColor } from '@/lib/utils';
import { toast } from 'sonner';
import type { AttendanceLog, PunchStatus } from '@/types';

type PunchState = 'idle' | 'locating' | 'outside_radius' | 'punched_in' | 'day_complete';

const MyAttendanceView: React.FC = () => {
  const { orgUser } = useAuth();
  const { getTodayStatus, punchIn, punchOut, getMonthlyLogs, calculateSummary, findNearestLocation, getCurrentLocation } = useAttendance();

  const [time, setTime] = useState(new Date());
  const [punchState, setPunchState] = useState<PunchState>('idle');
  const [todayStatus, setTodayStatus] = useState<PunchStatus | null>(null);
  const [locationName, setLocationName] = useState<string>('');
  const [locationMessage, setLocationMessage] = useState('');
  const [monthlyLogs, setMonthlyLogs] = useState<AttendanceLog[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    if (!orgUser?.employee_id) return;
    try {
      setLoading(true);
      const status = await getTodayStatus();
      setTodayStatus(status);

      if (status.todayLog?.punch_in_time && status.todayLog?.punch_out_time) {
        setPunchState('day_complete');
      } else if (status.isPunchedIn) {
        setPunchState('punched_in');
      } else {
        setPunchState('idle');
      }

      // Try to get location name
      try {
        const geo = await getCurrentLocation();
        const { location } = await findNearestLocation(geo.latitude, geo.longitude);
        if (location) setLocationName(location.name);
      } catch { /* no location */ }

      const month = selectedMonth.getMonth() + 1;
      const year = selectedMonth.getFullYear();
      const logs = await getMonthlyLogs(orgUser.employee_id, month, year);
      setMonthlyLogs(logs);
    } catch (err) {
      console.error('Error fetching attendance:', err);
    } finally {
      setLoading(false);
    }
  }, [orgUser?.employee_id, selectedMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePunchIn = async () => {
    setPunchState('locating');
    setLocationMessage('Getting your location...');
    const result = await punchIn();
    if (result.success) {
      toast.success(result.message);
      setPunchState('punched_in');
      fetchData();
    } else {
      toast.error(result.message);
      setPunchState(result.message.includes('from') ? 'outside_radius' : 'idle');
      setLocationMessage(result.message);
    }
  };

  const handlePunchOut = async () => {
    setPunchState('locating');
    const result = await punchOut();
    if (result.success) {
      toast.success(result.message);
      setPunchState('day_complete');
      fetchData();
    } else {
      toast.error(result.message);
      setPunchState('punched_in');
    }
  };

  // Summary calculation
  const summary = calculateSummary(monthlyLogs, 22);

  // Calendar
  const monthStart = startOfMonth(selectedMonth);
  const monthEnd = endOfMonth(selectedMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDay = getDay(monthStart); // 0=Sun
  const logMap = new Map(monthlyLogs.map(l => [l.date, l]));

  // Recent logs (last 10)
  const recentLogs = [...monthlyLogs].reverse().slice(0, 10);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Punch In/Out Card — now uses camera + geo */}
      <PunchCard />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Present', value: summary.present, emoji: '✅' },
          { label: 'Late', value: summary.late, emoji: '⚠️' },
          { label: 'Absent', value: summary.absent, emoji: '🔴' },
          { label: 'On Leave', value: summary.on_leave, emoji: '🟣' },
          { label: 'Total Hours', value: formatHours(summary.total_hours), emoji: '⏱️' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-2 py-3 px-4">
              <span className="text-lg">{s.emoji}</span>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-semibold text-foreground">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly Calendar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Monthly Calendar</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setSelectedMonth(subMonths(selectedMonth, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium min-w-[120px] text-center">
              {format(selectedMonth, 'MMMM yyyy')}
            </span>
            <Button variant="ghost" size="icon" onClick={() => setSelectedMonth(addMonths(selectedMonth, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelectedMonth(new Date())}>
              This Month
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px rounded-lg border border-border overflow-hidden bg-border">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="bg-muted py-2 text-center text-xs font-medium text-muted-foreground">
                {d}
              </div>
            ))}
            {/* Empty cells for days before month start (Monday-based) */}
            {Array.from({ length: (startDay + 6) % 7 }).map((_, i) => (
              <div key={`empty-${i}`} className="bg-card h-16" />
            ))}
            {days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const log = logMap.get(dateStr);
              const future = isFuture(day) && !isToday(day);
              const weekend = isWeekend(day);

              return (
                <Tooltip key={dateStr}>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        'relative flex h-16 flex-col items-center justify-between bg-card p-1.5 transition-colors',
                        isToday(day) && 'ring-2 ring-inset ring-primary',
                        weekend && !log && 'bg-muted/50'
                      )}
                    >
                      <span className={cn('text-xs', future ? 'text-muted-foreground/40' : 'text-foreground')}>
                        {format(day, 'd')}
                      </span>
                      {!future && log && (
                        <div
                          className="mb-1 h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: getAttendanceDotColor(log.status) }}
                        />
                      )}
                      {!future && !log && !weekend && !isFuture(day) && (
                        <div className="mb-1 h-2.5 w-2.5 rounded-full bg-destructive/60" />
                      )}
                    </div>
                  </TooltipTrigger>
                  {log && (
                    <TooltipContent>
                      <p className="capitalize font-medium">{log.status.replace('_', ' ')}</p>
                      {log.punch_in_time && <p className="text-xs">In: {format(new Date(log.punch_in_time), 'hh:mm a')}</p>}
                      {log.punch_out_time && <p className="text-xs">Out: {format(new Date(log.punch_out_time), 'hh:mm a')}</p>}
                      {log.total_hours != null && <p className="text-xs">{formatHours(log.total_hours)}</p>}
                    </TooltipContent>
                  )}
                </Tooltip>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No attendance records this month.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Day</TableHead>
                  <TableHead>Punch In</TableHead>
                  <TableHead>Punch Out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{format(new Date(log.date), 'dd MMM')}</TableCell>
                    <TableCell>{format(new Date(log.date), 'EEE')}</TableCell>
                    <TableCell>{log.punch_in_time ? format(new Date(log.punch_in_time), 'hh:mm a') : '—'}</TableCell>
                    <TableCell>{log.punch_out_time ? format(new Date(log.punch_out_time), 'hh:mm a') : '—'}</TableCell>
                    <TableCell>{log.total_hours != null ? formatHours(log.total_hours) : '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Badge variant="secondary" className={cn('text-xs capitalize', getAttendanceColor(log.status))}>
                          {log.status.replace('_', ' ')}
                        </Badge>
                        {log.is_regularized && <Pencil className="h-3 w-3 text-muted-foreground" />}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MyAttendanceView;
