// src/hooks/useAttendancePunch.ts
// Complete punch-in/out hook with Ola Maps + selfie + edge function

import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/context/OrgContext";
import { useAuth } from "@/context/AuthContext";
import {
  getCurrentPosition,
  validateGeoClientSide,
  getAccuracyLabel,
  formatDistance,
  type OlaMapLocation,
  type GeoValidationResult,
} from "@/lib/olaMaps";
import {
  startCamera,
  stopCamera,
  captureFrame,
  flashEffect,
  compressIfNeeded,
  checkCameraAvailability,
  getDeviceInfo,
  type SelfieResult,
} from "@/lib/selfieCapture";

export type PunchStep =
  | "idle"
  | "getting_location"
  | "location_ready"
  | "opening_camera"
  | "camera_ready"
  | "capturing"
  | "uploading"
  | "success"
  | "error";

export interface PunchState {
  step: PunchStep;
  location: OlaMapLocation | null;
  geoResult: GeoValidationResult | null;
  selfie: SelfieResult | null;
  cameraStream: MediaStream | null;
  result: PunchResult | null;
  error: string | null;
  countdown: number;
}

export interface PunchResult {
  logId: string;
  punchTime: string;
  status: string;
  isLate: boolean;
  isWFH: boolean;
  totalHours?: number;
  geoValid: boolean;
  address: string;
  selfieUrl: string;
}

export interface AttendanceLog {
  id: string;
  date: string;
  punch_in_time?: string;
  punch_out_time?: string;
  punch_in_selfie_url?: string;
  punch_out_selfie_url?: string;
  punch_in_address?: string;
  punch_out_address?: string;
  punch_in_location_name?: string;
  punch_out_location_name?: string;
  total_hours?: number;
  status: string;
  is_wfh: boolean;
  punch_in_geo_valid?: boolean;
  punch_out_geo_valid?: boolean;
  punch_in_distance_m?: number;
  punch_out_distance_m?: number;
}

const INITIAL_STATE: PunchState = {
  step: "idle",
  location: null,
  geoResult: null,
  selfie: null,
  cameraStream: null,
  result: null,
  error: null,
  countdown: 0,
};

export function useAttendancePunch() {
  const { org } = useOrg();
  const { orgUser } = useAuth();
  const myEmployee = orgUser;

  const [state, setState] = useState<PunchState>(INITIAL_STATE);
  const [todayLog, setTodayLog] = useState<AttendanceLog | null>(null);
  const [offices, setOffices] = useState<any[]>([]);
  const [orgSettings, setOrgSettings] = useState<any>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const set = useCallback((patch: Partial<PunchState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => {
    stopCamera(state.cameraStream);
    setState(INITIAL_STATE);
  }, [state.cameraStream]);

  // On mount: fetch today log + offices + settings
  useEffect(() => {
    if (!org || !myEmployee?.employee_id) return;

    const today = new Date().toISOString().split("T")[0];

    supabase
      .from("attendance_logs")
      .select("*")
      .eq("org_id", org.id)
      .eq("employee_id", myEmployee.employee_id)
      .eq("date", today)
      .maybeSingle()
      .then(({ data }) => setTodayLog(data as any));

    supabase
      .from("attendance_locations")
      .select("id, name, latitude, longitude, radius_meters")
      .eq("org_id", org.id)
      .eq("is_active", true)
      .then(({ data }) => setOffices(data || []));

    supabase
      .from("org_settings")
      .select("geo_attendance_enabled, geo_strict_mode, selfie_required, wfh_punch_allowed, max_punch_accuracy_m")
      .eq("org_id", org.id)
      .single()
      .then(({ data }) => setOrgSettings(data));
  }, [org, myEmployee]);

  const punchType: "in" | "out" | "done" = todayLog?.punch_in_time
    ? todayLog?.punch_out_time ? "done" : "out"
    : "in";

  // STEP 1: Get GPS location
  const getLocation = useCallback(async (): Promise<OlaMapLocation | null> => {
    set({ step: "getting_location", error: null });
    try {
      const pos = await getCurrentPosition();
      const location: OlaMapLocation = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: pos.timestamp,
      };
      const geoResult = validateGeoClientSide(location.lat, location.lng, offices, location.accuracy);
      set({ step: "location_ready", location, geoResult });
      return location;
    } catch (err: any) {
      const msg =
        err.code === 1 ? "Location permission denied. Please enable location access." :
        err.code === 2 ? "Location unavailable. Check your GPS signal." :
        err.code === 3 ? "Location request timed out. Please try again." :
        "Could not get your location.";
      set({ step: "error", error: msg });
      return null;
    }
  }, [offices, set]);

  // STEP 2: Open camera
  const openCamera = useCallback(async (): Promise<boolean> => {
    set({ step: "opening_camera" });
    try {
      const { available } = await checkCameraAvailability();
      if (!available) {
        if (!orgSettings?.selfie_required) {
          set({ step: "camera_ready" });
          return true;
        }
        set({ step: "error", error: "Camera not available. Selfie is required for attendance." });
        return false;
      }
      if (!videoRef.current) {
        set({ step: "error", error: "Camera element not ready." });
        return false;
      }
      const stream = await startCamera(videoRef.current);
      set({ step: "camera_ready", cameraStream: stream });
      return true;
    } catch (err: any) {
      const msg =
        err.name === "NotAllowedError" ? "Camera permission denied. Please allow camera access." :
        err.name === "NotFoundError" ? "No camera found on this device." :
        "Could not open camera. Please try again.";
      set({ step: "error", error: msg });
      return false;
    }
  }, [orgSettings, set]);

  // STEP 3: Capture selfie with countdown
  const captureSelfie = useCallback(async (): Promise<SelfieResult | null> => {
    if (!videoRef.current) return null;

    for (let i = 3; i >= 1; i--) {
      set({ countdown: i });
      await new Promise((r) => setTimeout(r, 1000));
    }
    set({ countdown: 0, step: "capturing" });

    if (containerRef.current) flashEffect(containerRef.current);

    let selfie = captureFrame(videoRef.current, 0.85, 640);
    selfie = await compressIfNeeded(selfie, 500);

    stopCamera(state.cameraStream);
    set({ selfie, cameraStream: null });
    return selfie;
  }, [state.cameraStream, set]);

  // STEP 4: Submit punch
  const submitPunch = useCallback(async (
    location: OlaMapLocation,
    selfie: SelfieResult | null,
    isWFH = false
  ): Promise<boolean> => {
    set({ step: "uploading" });
    try {
      const { data, error } = await supabase.functions.invoke(
        "attendance-punch",
        {
          body: {
            org_id: org!.id,
            employee_id: myEmployee!.employee_id,
            punch_type: punchType === "done" ? "out" : punchType,
            lat: location.lat,
            lng: location.lng,
            accuracy: location.accuracy,
            selfie_b64: selfie?.b64Data || "",
            selfie_mime: selfie?.mimeType || "image/jpeg",
            is_wfh: isWFH,
            device_info: getDeviceInfo(),
          },
        }
      );

      if (error || !data?.success) {
        const msg = data?.message || error?.message || "Punch failed. Please try again.";
        set({ step: "error", error: msg });
        return false;
      }

      const result: PunchResult = {
        logId: data.log_id,
        punchTime: data.punch_in_time || data.punch_out_time,
        status: data.status,
        isLate: data.is_late || false,
        isWFH,
        totalHours: data.total_hours,
        geoValid: data.geo?.valid || false,
        address: data.address || "",
        selfieUrl: data.selfie_url || "",
      };

      // Refresh today log
      const today = new Date().toISOString().split("T")[0];
      const { data: refreshed } = await supabase
        .from("attendance_logs")
        .select("*")
        .eq("org_id", org!.id)
        .eq("employee_id", myEmployee!.employee_id)
        .eq("date", today)
        .maybeSingle();

      setTodayLog(refreshed as any);
      set({ step: "success", result });
      return true;
    } catch (err: any) {
      set({ step: "error", error: err.message });
      return false;
    }
  }, [org, myEmployee, punchType, set]);

  // FULL FLOW: geo → camera → selfie → submit
  const startPunchFlow = useCallback(async (isWFH = false) => {
    reset();

    const location = await getLocation();
    if (!location) return;

    const geoResult = validateGeoClientSide(location.lat, location.lng, offices, location.accuracy);
    if (orgSettings?.geo_strict_mode && !isWFH && !geoResult.valid) {
      set({
        step: "error",
        error: `You are ${formatDistance(geoResult.distanceMeters)} from ${geoResult.locationName}. Minimum distance: ${formatDistance(geoResult.radiusMeters || 0)}.`,
      });
      return;
    }

    if (orgSettings?.selfie_required !== false) {
      const cameraOk = await openCamera();
      if (!cameraOk) return;
    } else {
      await submitPunch(location, null, isWFH);
    }
  }, [getLocation, openCamera, submitPunch, reset, offices, orgSettings, set]);

  const takeSelfieAndSubmit = useCallback(async (isWFH = false) => {
    const selfie = await captureSelfie();
    if (!state.location) return;
    await submitPunch(state.location, selfie, isWFH);
  }, [captureSelfie, submitPunch, state.location]);

  const isLoading = ["getting_location", "opening_camera", "capturing", "uploading"].includes(state.step);

  const geoStatus = state.geoResult
    ? state.geoResult.valid ? "valid" : "invalid"
    : "unknown";

  const accuracyInfo = state.location ? getAccuracyLabel(state.location.accuracy) : null;

  return {
    state, todayLog, offices, orgSettings, punchType, isLoading, geoStatus, accuracyInfo,
    videoRef, containerRef,
    startPunchFlow, takeSelfieAndSubmit, reset,
    getLocation, openCamera, captureSelfie, submitPunch,
  };
}
