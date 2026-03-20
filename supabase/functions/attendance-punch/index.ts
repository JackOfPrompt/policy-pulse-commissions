import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const {
      org_id, employee_id, punch_type, lat, lng, accuracy,
      selfie_b64, selfie_mime, is_wfh, device_info,
    } = await req.json();

    if (!org_id || !employee_id || !punch_type) {
      return jsonRes({ success: false, message: "Missing required fields" }, 400);
    }

    const today = new Date().toISOString().split("T")[0];
    const now = new Date().toISOString();

    // 1. Get org settings
    const { data: settings } = await supabase
      .from("org_settings")
      .select("work_start_time, late_grace_minutes, half_day_hours, geo_attendance_enabled, geo_strict_mode, selfie_required, geo_radius_meters")
      .eq("org_id", org_id)
      .single();

    // 2. Geo validation against attendance_locations
    let geoValid = true;
    let distanceM = 0;
    let locationId: string | null = null;
    let locationName = "";

    if (settings?.geo_attendance_enabled) {
      const { data: locations } = await supabase
        .from("attendance_locations")
        .select("id, name, latitude, longitude, radius_meters")
        .eq("org_id", org_id)
        .eq("is_active", true);

      if (locations && locations.length > 0) {
        let minDist = Infinity;
        let nearest = locations[0];
        for (const loc of locations) {
          const d = haversine(lat, lng, Number(loc.latitude), Number(loc.longitude));
          if (d < minDist) { minDist = d; nearest = loc; }
        }
        distanceM = Math.round(minDist);
        locationId = nearest.id;
        locationName = nearest.name;
        geoValid = minDist <= nearest.radius_meters;

        if (settings.geo_strict_mode && !is_wfh && !geoValid) {
          return jsonRes({
            success: false,
            message: `You are ${distanceM}m from ${locationName}. Maximum allowed: ${nearest.radius_meters}m.`,
            geo: { valid: false, distanceMeters: distanceM, locationName },
          }, 403);
        }
      }
    }

    // 3. Reverse geocode via Ola Maps (best effort)
    let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const olaKey = Deno.env.get("OLA_MAPS_API_KEY");
    if (olaKey) {
      try {
        const geoRes = await fetch(
          `https://api.olamaps.io/places/v1/reverse-geocode?latlng=${lat},${lng}&api_key=${olaKey}`,
          { headers: { "X-Request-Id": crypto.randomUUID() } }
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          address = geoData.results?.[0]?.formatted_address || address;
        }
      } catch { /* ignore geocode errors */ }
    }

    // 4. Upload selfie to Supabase Storage (if provided)
    let selfieUrl = "";
    if (selfie_b64) {
      const bytes = Uint8Array.from(atob(selfie_b64), (c) => c.charCodeAt(0));
      const ext = selfie_mime === "image/png" ? "png" : "jpg";
      const path = `${org_id}/${employee_id}/${today}_${punch_type}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("attendance-selfies")
        .upload(path, bytes, {
          contentType: selfie_mime || "image/jpeg",
          upsert: true,
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from("attendance-selfies")
          .getPublicUrl(path);
        selfieUrl = urlData?.publicUrl || "";

        // For private buckets, create a signed URL instead
        const { data: signedData } = await supabase.storage
          .from("attendance-selfies")
          .createSignedUrl(path, 86400); // 24h
        if (signedData?.signedUrl) selfieUrl = signedData.signedUrl;
      }
    }

    // 5. Determine status (late check)
    let status = "present";
    let isLate = false;
    if (punch_type === "in" && settings?.work_start_time) {
      const [h, m] = settings.work_start_time.split(":").map(Number);
      const grace = settings.late_grace_minutes || 15;
      const startMinutes = h * 60 + m + grace;
      const currentDate = new Date();
      // Use IST offset (+5:30)
      const istOffset = 5.5 * 60;
      const utcMinutes = currentDate.getUTCHours() * 60 + currentDate.getUTCMinutes();
      const istMinutes = utcMinutes + istOffset;
      if (istMinutes > startMinutes) {
        isLate = true;
        status = "late";
      }
    }

    // 6. Upsert attendance log
    if (punch_type === "in") {
      const { data: log, error: insertErr } = await supabase
        .from("attendance_logs")
        .upsert({
          org_id,
          employee_id,
          date: today,
          punch_in_time: now,
          punch_in_lat: lat,
          punch_in_lng: lng,
          punch_in_location: locationId,
          punch_in_selfie_url: selfieUrl || null,
          punch_in_address: address,
          punch_in_location_name: locationName || null,
          punch_in_geo_valid: geoValid,
          punch_in_distance_m: distanceM,
          punch_in_accuracy: accuracy,
          is_wfh: is_wfh || false,
          device_info: device_info || null,
          status,
        }, { onConflict: "org_id,employee_id,date" })
        .select("id")
        .single();

      if (insertErr) {
        console.error("Insert error:", insertErr);
        return jsonRes({ success: false, message: "Failed to record punch-in" }, 500);
      }

      return jsonRes({
        success: true,
        log_id: log?.id,
        punch_in_time: now,
        status,
        is_late: isLate,
        address,
        selfie_url: selfieUrl,
        geo: { valid: geoValid, distanceMeters: distanceM, locationName },
      });
    } else {
      // Punch out
      const { data: existing } = await supabase
        .from("attendance_logs")
        .select("id, punch_in_time")
        .eq("org_id", org_id)
        .eq("employee_id", employee_id)
        .eq("date", today)
        .single();

      if (!existing) {
        return jsonRes({ success: false, message: "No punch-in found for today" }, 400);
      }

      let totalHours: number | null = null;
      if (existing.punch_in_time) {
        totalHours = Math.round(
          (new Date(now).getTime() - new Date(existing.punch_in_time).getTime()) / 3600000 * 100
        ) / 100;
      }

      // Determine status based on hours
      let outStatus = status;
      if (totalHours != null && settings?.half_day_hours) {
        if (totalHours < Number(settings.half_day_hours)) {
          outStatus = "half_day";
        }
      }

      const { error: updateErr } = await supabase
        .from("attendance_logs")
        .update({
          punch_out_time: now,
          punch_out_lat: lat,
          punch_out_lng: lng,
          punch_out_location: locationId,
          punch_out_selfie_url: selfieUrl || null,
          punch_out_address: address,
          punch_out_location_name: locationName || null,
          punch_out_geo_valid: geoValid,
          punch_out_distance_m: distanceM,
          punch_out_accuracy: accuracy,
          total_hours: totalHours,
          status: outStatus,
        })
        .eq("id", existing.id);

      if (updateErr) {
        console.error("Update error:", updateErr);
        return jsonRes({ success: false, message: "Failed to record punch-out" }, 500);
      }

      return jsonRes({
        success: true,
        log_id: existing.id,
        punch_out_time: now,
        total_hours: totalHours,
        status: outStatus,
        is_late: false,
        address,
        selfie_url: selfieUrl,
        geo: { valid: geoValid, distanceMeters: distanceM, locationName },
      });
    }
  } catch (err: any) {
    console.error("Attendance punch error:", err);
    return jsonRes({ success: false, message: err.message }, 500);
  }
});

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
