import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { AttendanceLog, AttendanceSummary, AttendanceLocation, PunchStatus, GeoLocation } from '@/types';
import { format } from 'date-fns';

export function useAttendance() {
  const { org, orgUser } = useAuth();

  // ── FETCH TODAY'S STATUS for current employee ──
  async function getTodayStatus(): Promise<PunchStatus> {
    if (!org?.id || !orgUser?.employee_id) {
      return { isPunchedIn: false, canPunchIn: false, canPunchOut: false };
    }
    const today = format(new Date(), 'yyyy-MM-dd');
    const { data } = await supabase
      .from('attendance_logs')
      .select('*')
      .eq('org_id', org.id)
      .eq('employee_id', orgUser.employee_id)
      .eq('date', today)
      .maybeSingle();

    return {
      isPunchedIn: !!data?.punch_in_time && !data?.punch_out_time,
      todayLog: data as AttendanceLog | undefined,
      canPunchIn: !data?.punch_in_time,
      canPunchOut: !!data?.punch_in_time && !data?.punch_out_time,
    };
  }

  // ── GET CURRENT LOCATION ──
  async function getCurrentLocation(): Promise<GeoLocation> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
        (err) => reject(new Error(err.message)),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }

  // ── CALCULATE DISTANCE (Haversine formula) ──
  function getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // ── FIND NEAREST OFFICE LOCATION ──
  async function findNearestLocation(lat: number, lng: number): Promise<{ location: AttendanceLocation | null; distance: number; isWithinRadius: boolean }> {
    if (!org?.id) return { location: null, distance: 0, isWithinRadius: true };

    const { data: locations } = await supabase
      .from('attendance_locations')
      .select('*')
      .eq('org_id', org.id)
      .eq('is_active', true);

    if (!locations || locations.length === 0) {
      return { location: null, distance: 0, isWithinRadius: true };
    }

    let nearest = locations[0] as AttendanceLocation;
    let minDist = getDistanceMeters(lat, lng, Number(locations[0].latitude), Number(locations[0].longitude));

    for (const loc of locations.slice(1)) {
      const dist = getDistanceMeters(lat, lng, Number(loc.latitude), Number(loc.longitude));
      if (dist < minDist) {
        minDist = dist;
        nearest = loc as AttendanceLocation;
      }
    }

    return {
      location: nearest,
      distance: Math.round(minDist),
      isWithinRadius: minDist <= (nearest.radius_meters ?? 100),
    };
  }

  // ── PUNCH IN ──
  async function punchIn(options?: { skipGeoCheck?: boolean }): Promise<{ success: boolean; message: string }> {
    try {
      if (!org?.id || !orgUser?.employee_id) {
        return { success: false, message: 'No org or employee context' };
      }

      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();
      let lat: number | undefined;
      let lng: number | undefined;
      let locationId: string | undefined;

      try {
        const geo = await getCurrentLocation();
        lat = geo.latitude;
        lng = geo.longitude;

        const { data: settings } = await supabase
          .from('org_settings')
          .select('geo_attendance_enabled, geo_radius_meters, work_start_time, late_grace_minutes')
          .eq('org_id', org.id)
          .single();

        if (settings?.geo_attendance_enabled && !options?.skipGeoCheck) {
          const { location, distance, isWithinRadius } = await findNearestLocation(lat, lng);
          if (!isWithinRadius) {
            return {
              success: false,
              message: `You are ${distance}m from the nearest office (${location?.name}). Must be within ${location?.radius_meters}m to punch in.`,
            };
          }
          locationId = location?.id;
        }
      } catch (geoErr) {
        console.warn('Geo failed:', geoErr);
      }

      // Determine status (present or late)
      const { data: settings } = await supabase
        .from('org_settings')
        .select('work_start_time, late_grace_minutes')
        .eq('org_id', org.id)
        .single();

      let status: 'present' | 'late' = 'present';
      if (settings?.work_start_time) {
        const [h, m] = settings.work_start_time.split(':').map(Number);
        const workStart = new Date();
        workStart.setHours(h, m + (settings.late_grace_minutes || 0), 0, 0);
        if (new Date() > workStart) status = 'late';
      }

      const { error } = await supabase
        .from('attendance_logs')
        .insert({
          org_id: org.id,
          employee_id: orgUser.employee_id,
          date: today,
          punch_in_time: now,
          punch_in_lat: lat,
          punch_in_lng: lng,
          punch_in_location: locationId,
          status,
        });

      if (error) throw error;
      return { success: true, message: `Punched in at ${format(new Date(), 'hh:mm a')}` };
    } catch (err: any) {
      return { success: false, message: err.message || 'Failed to punch in' };
    }
  }

  // ── PUNCH OUT ──
  async function punchOut(): Promise<{ success: boolean; message: string }> {
    try {
      if (!org?.id || !orgUser?.employee_id) {
        return { success: false, message: 'No org or employee context' };
      }

      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();
      let lat: number | undefined;
      let lng: number | undefined;

      try {
        const geo = await getCurrentLocation();
        lat = geo.latitude;
        lng = geo.longitude;
      } catch { /* allow without geo */ }

      const { error } = await supabase
        .from('attendance_logs')
        .update({
          punch_out_time: now,
          punch_out_lat: lat,
          punch_out_lng: lng,
        })
        .eq('org_id', org.id)
        .eq('employee_id', orgUser.employee_id)
        .eq('date', today);

      if (error) throw error;
      return { success: true, message: `Punched out at ${format(new Date(), 'hh:mm a')}` };
    } catch (err: any) {
      return { success: false, message: err.message || 'Failed to punch out' };
    }
  }

  // ── FETCH MONTHLY LOGS (for a specific employee) ──
  async function getMonthlyLogs(employeeId: string, month: number, year: number): Promise<AttendanceLog[]> {
    if (!org?.id) return [];

    const start = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
    const end = format(new Date(year, month, 0), 'yyyy-MM-dd');

    const { data, error } = await supabase
      .from('attendance_logs')
      .select('*')
      .eq('org_id', org.id)
      .eq('employee_id', employeeId)
      .gte('date', start)
      .lte('date', end)
      .order('date', { ascending: true });

    if (error) throw error;
    return (data || []) as AttendanceLog[];
  }

  // ── FETCH ALL EMPLOYEES ATTENDANCE FOR A DATE (HR view) ──
  async function getDailyReport(date: string): Promise<AttendanceLog[]> {
    if (!org?.id) return [];

    const { data, error } = await supabase
      .from('attendance_logs')
      .select(`
        *,
        employee:employees!employee_id(id, first_name, last_name, employee_code, profile_photo_url)
      `)
      .eq('org_id', org.id)
      .eq('date', date)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data || []) as AttendanceLog[];
  }

  // ── CALCULATE MONTHLY SUMMARY ──
  function calculateSummary(logs: AttendanceLog[], workingDays: number): AttendanceSummary {
    const summary = {
      present: 0, absent: 0, half_day: 0,
      late: 0, on_leave: 0, holidays: 0, weekends: 0,
    };
    let totalHours = 0;

    for (const log of logs) {
      const key = log.status as keyof typeof summary;
      if (key in summary) {
        summary[key] = (summary[key] || 0) + 1;
      }
      totalHours += log.total_hours || 0;
    }

    const attended = summary.present + summary.late + summary.half_day * 0.5;
    return {
      employee_id: logs[0]?.employee_id || '',
      month: 0,
      year: 0,
      working_days: workingDays,
      ...summary,
      total_hours: Math.round(totalHours * 10) / 10,
      attendance_percentage: workingDays > 0
        ? Math.round((attended / workingDays) * 100)
        : 0,
    };
  }

  // ── REGULARIZE ATTENDANCE (HR override) ──
  async function regularizeAttendance(
    logId: string,
    updates: { status?: AttendanceLog['status']; punch_in_time?: string; punch_out_time?: string; notes?: string }
  ): Promise<void> {
    if (!org?.id || !orgUser?.employee_id) return;

    const { error } = await supabase
      .from('attendance_logs')
      .update({ ...updates, is_regularized: true, regularized_by: orgUser.employee_id })
      .eq('id', logId)
      .eq('org_id', org.id);

    if (error) throw error;
  }

  // ── FETCH OFFICE LOCATIONS ──
  async function getLocations(): Promise<AttendanceLocation[]> {
    if (!org?.id) return [];

    const { data, error } = await supabase
      .from('attendance_locations')
      .select('*')
      .eq('org_id', org.id)
      .order('name');

    if (error) throw error;
    return (data || []) as AttendanceLocation[];
  }

  // ── SAVE OFFICE LOCATION ──
  async function saveLocation(
    location: Omit<AttendanceLocation, 'id' | 'org_id' | 'created_at'>,
    id?: string
  ): Promise<void> {
    if (!org?.id) return;

    if (id) {
      const { error } = await supabase
        .from('attendance_locations')
        .update(location)
        .eq('id', id)
        .eq('org_id', org.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('attendance_locations')
        .insert({ ...location, org_id: org.id });
      if (error) throw error;
    }
  }

  // ── DELETE OFFICE LOCATION ──
  async function deleteLocation(id: string): Promise<void> {
    if (!org?.id) return;

    const { error } = await supabase
      .from('attendance_locations')
      .delete()
      .eq('id', id)
      .eq('org_id', org.id);
    if (error) throw error;
  }

  return {
    getTodayStatus,
    getCurrentLocation,
    getDistanceMeters,
    findNearestLocation,
    punchIn,
    punchOut,
    getMonthlyLogs,
    getDailyReport,
    calculateSummary,
    regularizeAttendance,
    getLocations,
    saveLocation,
    deleteLocation,
  };
}
