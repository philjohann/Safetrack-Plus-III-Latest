-- Add device info columns to tracked_devices table
ALTER TABLE public.tracked_devices 
ADD COLUMN IF NOT EXISTS device_brand text,
ADD COLUMN IF NOT EXISTS device_model text,
ADD COLUMN IF NOT EXISTS device_os text,
ADD COLUMN IF NOT EXISTS device_os_version text,
ADD COLUMN IF NOT EXISTS device_browser text,
ADD COLUMN IF NOT EXISTS device_type text,
ADD COLUMN IF NOT EXISTS battery_level numeric,
ADD COLUMN IF NOT EXISTS battery_charging boolean;