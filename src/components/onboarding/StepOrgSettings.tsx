import React, { useState } from 'react';
import { Loader2, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Props {
  orgId: string;
  onNext: () => void;
  onBack: () => void;
}

const StepOrgSettings: React.FC<Props> = ({ orgId, onNext, onBack }) => {
  const [isLoading, setIsLoading] = useState(false);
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
  const [probation, setProbation] = useState(90);
  const [noticePeriod, setNoticePeriod] = useState(30);
  const [payrollDay, setPayrollDay] = useState(1);
  const [compOff, setCompOff] = useState(false);
  const [sandwichRule, setSandwichRule] = useState(false);

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.from('org_settings').upsert({
        org_id: orgId,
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
        probation_period_days: probation,
        notice_period_days: noticePeriod,
        payroll_run_day: payrollDay,
        comp_off_enabled: compOff,
        sandwich_rule_enabled: sandwichRule,
      });
      if (error) throw error;
      toast.success('Work policies saved');
      onNext();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2 className="font-display text-xl font-semibold text-foreground">Set your work policies</h2>
      <p className="mt-1 text-sm text-muted-foreground">These defaults apply to all employees. You can change them later.</p>

      <div className="mt-6 space-y-6">
        {/* Working Days */}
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

        {/* Work Times */}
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

        {/* Late Grace */}
        <div className="space-y-1.5">
          <Label>Late Grace Period (minutes)</Label>
          <Input type="number" value={lateGrace} onChange={(e) => setLateGrace(Number(e.target.value))} min={0} max={60} className="w-32" />
        </div>

        {/* Geo Attendance */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Switch checked={geoEnabled} onCheckedChange={setGeoEnabled} />
            <Label>Enable Geo-attendance</Label>
          </div>
          {geoEnabled && (
            <div className="space-y-4 pl-10">
              <div className="space-y-1.5">
                <Label>Geo Radius (meters)</Label>
                <Input type="number" value={geoRadius} onChange={(e) => setGeoRadius(Number(e.target.value))} min={50} className="w-32" />
              </div>
              <div className="space-y-1.5">
                <Label>Max GPS Accuracy (meters)</Label>
                <Input type="number" value={maxPunchAccuracy} onChange={(e) => setMaxPunchAccuracy(Number(e.target.value))} min={1} className="w-32" />
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={geoStrictMode} onCheckedChange={setGeoStrictMode} />
                <Label>Strict Geo-fence</Label>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Switch checked={selfieRequired} onCheckedChange={setSelfieRequired} />
            <Label>Require Selfie for Attendance</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={wfhPunchAllowed} onCheckedChange={setWfhPunchAllowed} />
            <Label>Allow Work From Home Punch</Label>
          </div>
        </div>

        {/* Period settings */}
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

        {/* Toggles */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Switch checked={compOff} onCheckedChange={setCompOff} />
            <Label>Enable Comp Off</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={sandwichRule} onCheckedChange={setSandwichRule} />
            <Label>Enable Sandwich Rule</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-xs">Weekend between two leave days counts as leave</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={onBack}>Back</Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};

export default StepOrgSettings;
