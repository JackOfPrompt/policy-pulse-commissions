
-- Add new columns to attendance_logs for selfie + geo data
ALTER TABLE public.attendance_logs
  ADD COLUMN IF NOT EXISTS punch_in_selfie_url text,
  ADD COLUMN IF NOT EXISTS punch_out_selfie_url text,
  ADD COLUMN IF NOT EXISTS punch_in_address text,
  ADD COLUMN IF NOT EXISTS punch_out_address text,
  ADD COLUMN IF NOT EXISTS punch_in_location_name text,
  ADD COLUMN IF NOT EXISTS punch_out_location_name text,
  ADD COLUMN IF NOT EXISTS punch_in_geo_valid boolean,
  ADD COLUMN IF NOT EXISTS punch_out_geo_valid boolean,
  ADD COLUMN IF NOT EXISTS punch_in_distance_m numeric,
  ADD COLUMN IF NOT EXISTS punch_out_distance_m numeric,
  ADD COLUMN IF NOT EXISTS punch_in_accuracy numeric,
  ADD COLUMN IF NOT EXISTS punch_out_accuracy numeric,
  ADD COLUMN IF NOT EXISTS is_wfh boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS device_info text;

-- Add new org_settings columns for attendance features
ALTER TABLE public.org_settings
  ADD COLUMN IF NOT EXISTS selfie_required boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS geo_strict_mode boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS wfh_punch_allowed boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_punch_accuracy_m integer DEFAULT 50;

-- Create attendance-selfies storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'attendance-selfies',
  'attendance-selfies',
  false,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for selfie upload
CREATE POLICY "selfie_upload" ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'attendance-selfies' AND
    auth.uid() IS NOT NULL
  );

CREATE POLICY "selfie_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'attendance-selfies' AND auth.uid() IS NOT NULL);
