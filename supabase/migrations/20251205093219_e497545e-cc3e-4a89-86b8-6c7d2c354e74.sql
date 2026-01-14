-- Enable realtime for tracked_devices table so geofence notifications work
ALTER PUBLICATION supabase_realtime ADD TABLE public.tracked_devices;