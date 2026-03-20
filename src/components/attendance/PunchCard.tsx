import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  Play, Square, CheckCircle, MapPin, AlertCircle,
  Camera, Loader2, XCircle, Home
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAttendancePunch } from '@/hooks/useAttendancePunch';
import { GeoPill } from './GeoPill';
import { formatDistance } from '@/lib/olaMaps';
import { cn } from '@/lib/utils';

const PunchCard: React.FC = () => {
  const {
    state, todayLog, punchType, isLoading,
    geoStatus, accuracyInfo, videoRef, containerRef,
    startPunchFlow, takeSelfieAndSubmit, reset, orgSettings
  } = useAttendancePunch();

  const [time, setTime] = useState(new Date());
  const [isWFH, setIsWFH] = useState(false);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-reset after success
  useEffect(() => {
    if (state.step === 'success') {
      const t = setTimeout(() => reset(), 5000);
      return () => clearTimeout(t);
    }
  }, [state.step, reset]);

  // Elapsed timer
  const getElapsed = () => {
    if (!todayLog?.punch_in_time || todayLog?.punch_out_time) return null;
    const inTime = new Date(todayLog.punch_in_time).getTime();
    const diff = time.getTime() - inTime;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  };

  // ─── VIEW: GETTING LOCATION ───
  if (state.step === 'getting_location') {
    return (
      <PunchCardShell>
        <div className="flex flex-col items-center gap-4 py-12">
          <div className="relative">
            <div className="h-12 w-12 rounded-full bg-primary/20 animate-ping absolute inset-0" />
            <MapPin size={48} className="relative text-primary" />
          </div>
          <p className="text-lg font-semibold text-foreground">Getting your location...</p>
          <p className="text-sm text-muted-foreground">Please allow location access when prompted</p>
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: LOCATION READY ───
  if (state.step === 'location_ready') {
    const geo = state.geoResult;
    return (
      <PunchCardShell>
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-primary" />
            <p className="font-semibold text-foreground">Location captured</p>
          </div>

          {geo && (
            <div className={cn(
              "flex items-center gap-2 rounded-xl border p-3",
              geo.valid
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-amber-50 border-amber-200 text-amber-700"
            )}>
              <MapPin size={18} className={geo.valid ? "text-emerald-500" : "text-amber-500"} />
              <div className="flex-1">
                <p className="font-medium text-sm">{geo.valid ? geo.locationName : `${formatDistance(geo.distanceMeters)} from ${geo.locationName}`}</p>
                <p className="text-xs opacity-80">
                  {geo.valid ? `${geo.distanceMeters}m from office center` : `Outside ${geo.radiusMeters}m radius`}
                </p>
              </div>
              {geo.valid ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            </div>
          )}

          {accuracyInfo && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">GPS Accuracy: ±{Math.round(state.location!.accuracy)}m</span>
              <span className={cn("font-medium", accuracyInfo.color)}>{accuracyInfo.label}</span>
            </div>
          )}

          <p className="text-sm text-muted-foreground">Preparing camera...</p>
          <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: CAMERA READY ───
  if (state.step === 'camera_ready' || state.step === 'capturing') {
    return (
      <PunchCardShell>
        <div className="space-y-4">
          <div>
            <p className="font-semibold text-foreground">Take your selfie</p>
            <p className="text-xs text-muted-foreground">Look at the camera</p>
          </div>

          <div ref={containerRef} className="relative rounded-2xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full aspect-[4/3] object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />
            {/* Face guide oval */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-40 h-52 border-2 border-dashed border-white/60 rounded-full" />
            </div>
            {/* Geo pill */}
            <div className="absolute bottom-3 left-3">
              <GeoPill geoResult={state.geoResult} small />
            </div>
            {/* Countdown */}
            {state.countdown > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-2xl">
                <span className="text-white text-8xl font-bold animate-pulse">
                  {state.countdown}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => takeSelfieAndSubmit(isWFH)}
              disabled={state.step === 'capturing'}
              className="w-16 h-16 rounded-full bg-background border-4 border-muted shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            >
              <Camera size={28} className="text-foreground" />
            </button>
            <button onClick={reset} className="text-sm text-muted-foreground hover:text-foreground">
              Cancel
            </button>
          </div>
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: UPLOADING ───
  if (state.step === 'uploading') {
    return (
      <PunchCardShell>
        <div className="flex flex-col items-center gap-4 py-12">
          <Loader2 size={48} className="text-primary animate-spin" />
          <p className="text-lg font-semibold text-foreground">Recording attendance...</p>
          <p className="text-sm text-muted-foreground">Uploading selfie & location</p>
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: SUCCESS ───
  if (state.step === 'success' && state.result) {
    const r = state.result;
    const punchTime = r.punchTime ? format(new Date(r.punchTime), 'hh:mm a') : '';
    return (
      <PunchCardShell>
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center">
            <CheckCircle size={36} className="text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-foreground">
            {punchType === 'out' || r.totalHours ? 'Punched Out!' : 'Punched In!'}
          </p>
          <p className="text-3xl font-bold tabular-nums text-foreground">{punchTime}</p>

          <div className="flex items-center gap-2">
            <span className={cn(
              "text-xs px-2 py-0.5 rounded-full font-medium",
              r.isLate ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
            )}>
              {r.isLate ? 'Late' : 'On Time'}
            </span>
            {r.isWFH && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">WFH</span>
            )}
          </div>

          {r.totalHours != null && (
            <p className="text-lg font-semibold text-foreground">
              {Math.floor(r.totalHours)}h {Math.round((r.totalHours % 1) * 60)}m worked today
            </p>
          )}

          <div className="flex items-center gap-3">
            {r.selfieUrl && (
              <img src={r.selfieUrl} alt="Selfie" className="w-14 h-14 rounded-full object-cover border-2 border-background shadow-sm" />
            )}
            {r.address && (
              <div className="text-sm text-muted-foreground flex items-center gap-1">
                <MapPin size={14} />
                <span className="truncate max-w-[200px]">{r.address}</span>
              </div>
            )}
          </div>

          {!r.geoValid && (
            <p className="text-xs text-amber-600 flex items-center gap-1">
              <AlertCircle size={12} /> Logged outside office radius
            </p>
          )}

          <Button variant="outline" size="sm" onClick={reset}>← Back</Button>
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: ERROR ───
  if (state.step === 'error') {
    return (
      <PunchCardShell>
        <div className="flex flex-col items-center gap-4 py-8">
          <XCircle size={48} className="text-destructive" />
          <p className="text-sm text-center text-destructive font-medium">{state.error}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={reset}>Try Again</Button>
            {orgSettings?.wfh_punch_allowed && state.error?.includes('from') && (
              <Button variant="secondary" onClick={() => startPunchFlow(true)}>
                <Home size={14} className="mr-1" /> Work From Home
              </Button>
            )}
          </div>
        </div>
      </PunchCardShell>
    );
  }

  // ─── VIEW: IDLE (default) ───
  const elapsed = getElapsed();

  return (
    <PunchCardShell>
      <div className="flex flex-col items-center gap-4">
        {/* Live Clock */}
        <div className="text-center">
          <p className="text-5xl font-bold tabular-nums text-foreground">
            {format(time, 'HH:mm:ss')}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {format(time, 'EEEE, dd MMMM yyyy')}
          </p>
        </div>

        {/* Status banner */}
        {punchType === 'in' && (
          <div className="w-full rounded-xl bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2.5 text-center text-sm font-medium">
            Not punched in yet
          </div>
        )}
        {punchType === 'out' && (
          <div className="w-full rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 text-center text-sm font-medium">
            Clocked in • {elapsed}
          </div>
        )}
        {punchType === 'done' && (
          <div className="w-full rounded-xl bg-muted border border-border text-muted-foreground px-4 py-2.5 text-center text-sm font-medium">
            Done for today • {todayLog?.total_hours ? `${Math.floor(todayLog.total_hours)}h ${Math.round((todayLog.total_hours % 1) * 60)}m` : '—'}
          </div>
        )}

        {/* Today's summary */}
        {todayLog?.punch_in_time && (
          <div className="w-full flex items-center justify-around text-sm text-muted-foreground border rounded-xl px-4 py-2">
            <span>IN: {format(new Date(todayLog.punch_in_time), 'hh:mm a')}</span>
            <span className="text-border">|</span>
            <span>OUT: {todayLog.punch_out_time ? format(new Date(todayLog.punch_out_time), 'hh:mm a') : '—'}</span>
            <span className="text-border">|</span>
            <span>{todayLog.total_hours != null ? `${Math.floor(todayLog.total_hours)}h ${Math.round((todayLog.total_hours % 1) * 60)}m` : '—'}</span>
          </div>
        )}

        {/* WFH toggle */}
        {orgSettings?.wfh_punch_allowed && punchType !== 'done' && (
          <div className="flex items-center gap-2">
            <Switch id="wfh" checked={isWFH} onCheckedChange={setIsWFH} />
            <Label htmlFor="wfh" className="text-sm text-muted-foreground cursor-pointer">
              Working from home today
            </Label>
          </div>
        )}

        {/* Main punch button */}
        {punchType === 'in' && (
          <button
            onClick={() => startPunchFlow(isWFH)}
            disabled={isLoading}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-lg flex items-center justify-center gap-3 shadow-sm active:scale-95 transition-all"
          >
            <Play size={22} fill="white" /> Punch In
          </button>
        )}
        {punchType === 'out' && (
          <button
            onClick={() => startPunchFlow(isWFH)}
            disabled={isLoading}
            className="w-full py-4 rounded-2xl bg-destructive hover:bg-destructive/90 text-white font-semibold text-lg flex items-center justify-center gap-3 shadow-sm active:scale-95 transition-all"
          >
            <Square size={22} fill="white" /> Punch Out
          </button>
        )}
        {punchType === 'done' && (
          <button disabled className="w-full py-4 rounded-2xl bg-muted text-muted-foreground font-semibold text-lg flex items-center justify-center gap-3 cursor-not-allowed">
            <CheckCircle size={22} /> Done for today
          </button>
        )}
      </div>
    </PunchCardShell>
  );
};

// Shell wrapper
const PunchCardShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Card className="max-w-[420px] mx-auto rounded-2xl border shadow-md">
    <CardContent className="p-6">{children}</CardContent>
  </Card>
);

export default PunchCard;
