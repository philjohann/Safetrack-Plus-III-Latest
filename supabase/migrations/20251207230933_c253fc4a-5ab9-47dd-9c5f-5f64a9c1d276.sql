-- Add notification settings columns to tracked_devices table
ALTER TABLE public.tracked_devices
ADD COLUMN IF NOT EXISTS notification_tone text DEFAULT 'default',
ADD COLUMN IF NOT EXISTS notification_volume numeric DEFAULT 80,
ADD COLUMN IF NOT EXISTS notification_duration numeric DEFAULT 5;