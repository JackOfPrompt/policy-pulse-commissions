import React, { useEffect, useState } from 'react';
import { Loader2, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const WorkPolicyTab: React.FC = () => {
  const { org } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingDays, setWorkingDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('18:00');
  const [lateGrace, setLateGrace] = useState(15);
  const [geoEnabled, setGeoEnabled] = useState(true);
  const [geoRadius, setGeoRadius] = useState(100);
  const [geoStrictMode, setGeoStrictMode] = useState(false);
  const [selfieRequired, setSelfieRequired] = useState(true);
  const [wfhPunchAllowed, setWfhPunchAllowed] = useState(true);
  const [maxPunchAccuracy, setMaxPunchAccuracy] = useState(50);
  const [overtimeEnabled, setOvertimeEnabled] = useState(false);
  const [compOff, setCompOff] = useState(false);
  const [sandwichRule, setSandwichRule] = useState(false);
  const [probation, setProbation] = useState(90);
  const [noticePeriod, setNoticePeriod] = useState(30);
  const [payrollDay, setPayrollDay] = useState(1);

  useEffect(() => {
    const load = async () => {
      if (!org) return;

      const { data, error } = await supabase
        .from('org_settings')
        .select('*')
        .eq('org_id', org.id)
        .single();

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      if (data) {
        setWorkingDays(data.working_days ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
        setWorkStart(data.work_start_time ?? '09:00');
        setWorkEnd(data.work_end_time ?? '18:00');
        setLateGrace(data.late_grace_minutes ?? 15);
        setGeoEnabled(data.geo_attendance_enabled ?? true);
        setGeoRadius(data.geo_radius_meters ?? 100);
        setGeoStrictMode(data.geo_strict_mode ?? false);
        setSelfieRequired(data.selfie_required ?? true);
        setWfhPunchAllowed(data.wfh_punch_allowed ?? true);
        setMaxPunchAccuracy(data.max_punch_accuracy_m ?? 50);
        setOvertimeEnabled(data.overtime_enabled ?? false);
        setCompOff(data.comp_off_enabled ?? false);
        setSandwichRule(data.sandwich_rule_enabled ?? false);
        setProbation(data.probation_period_days ?? 90);
        setNoticePeriod(data.notice_period_days ?? 30);
        setPayrollDay(data.payroll_run_day ?? 1);
      }

      setLoading(false);
    };

    void load();
  }, [org]);

  const toggleDay = (day: string) => {
    setWorkingDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleSave = async () => {
    if (!org) return;

    setSaving(true);
    const { error } = await supabase.from('org_settings').upsert({
      org_id: org.id,
      working_days: workingDays,
      work_start_time: workStart,
      work_end_time: workEnd,
      late_grace_minutes: lateGrace,
      geo_attendance_enabled: geoEnabled,
      geo_radius_meters: geoRadius,
      geo_strict_mode: geoStrictMode,
      selfie_required: selfieRequired,
      wfh_punch_allowed: wfhPunchAllowed,
      max_punch_accuracy_m: maxPunchAccuracy,
      overtime_enabled: overtimeEnabled,
      comp_off_enabled: compOff,
      sandwich_rule_enabled: sandwichRule,
      probation_period_days: probation,
      notice_period_days: noticePeriod,
      payroll_run_day: payrollDay,
    });

    if (error) toast.error(error.message);
    else toast.success('Work policies saved');

    setSaving(false);
  };

  if (loading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Work Hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Working Days</Label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    workingDays.includes(day)
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Work Start Time</Label>
              <Input type="time" value={workStart} onChange={(e) => setWorkStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Work End Time</Label>
              <Input type="time" value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Late Grace Period (minutes)</Label>
            <Input type="number" value={lateGrace} onChange={(e) => setLateGrace(Number(e.target.value))} min={0} max={60} className="w-32" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attendance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Switch checked={geoEnabled} onCheckedChange={setGeoEnabled} />
            <Label>Enable Geo-attendance</Label>
          </div>

          {geoEnabled && (
            <div className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Geo Radius (meters)</Label>
                <Input type="number" value={geoRadius} onChange={(e) => setGeoRadius(Number(e.target.value))} min={50} className="w-full" />
              </div>
              <div className="space-y-1.5">
                <Label>Max GPS Accuracy (meters)</Label>
                <Input type="number" value={maxPunchAccuracy} onChange={(e) => setMaxPunchAccuracy(Number(e.target.value))} min={1} className="w-full" />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch checked={geoStrictMode} onCheckedChange={setGeoStrictMode} />
                <Label>Block punch outside office radius</Label>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Switch checked={selfieRequired} onCheckedChange={setSelfieRequired} />
            <Label>Require selfie for punch</Label>
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={wfhPunchAllowed} onCheckedChange={setWfhPunchAllowed} />
            <Label>Allow work-from-home punch</Label>
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={overtimeEnabled} onCheckedChange={setOvertimeEnabled} />
            <Label>Enable Overtime</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Leave</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Switch checked={compOff} onCheckedChange={setCompOff} />
            <Label>Enable Comp Off</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={sandwichRule} onCheckedChange={setSandwichRule} />
            <Label>Enable Sandwich Rule</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 cursor-help text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-xs">Weekend between two leave days counts as leave</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>HR Defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Probation Period (days)</Label>
              <Input type="number" value={probation} onChange={(e) => setProbation(Number(e.target.value))} min={0} />
            </div>
            <div className="space-y-1.5">
              <Label>Notice Period (days)</Label>
              <Input type="number" value={noticePeriod} onChange={(e) => setNoticePeriod(Number(e.target.value))} min={0} />
            </div>
            <div className="space-y-1.5">
              <Label>Payroll Run Day (1-28)</Label>
              <Input type="number" value={payrollDay} onChange={(e) => setPayrollDay(Number(e.target.value))} min={1} max={28} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Work Policies
        </Button>
      </div>
    </div>
  );
};

export default WorkPolicyTab;
