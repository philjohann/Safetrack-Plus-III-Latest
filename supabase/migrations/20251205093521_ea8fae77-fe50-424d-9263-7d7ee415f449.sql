-- Create location history table
CREATE TABLE public.location_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES public.tracked_devices(id) ON DELETE CASCADE,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  location_name TEXT,
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_location_history_device_id ON public.location_history(device_id);
CREATE INDEX idx_location_history_recorded_at ON public.location_history(recorded_at DESC);

-- Enable RLS
ALTER TABLE public.location_history ENABLE ROW LEVEL SECURITY;

-- Users can view location history for their own devices
CREATE POLICY "Users can view own device location history"
ON public.location_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tracked_devices 
    WHERE tracked_devices.id = location_history.device_id 
    AND tracked_devices.user_id = auth.uid()
  )
);

-- Users can insert location history for their own devices
CREATE POLICY "Users can insert own device location history"
ON public.location_history
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tracked_devices 
    WHERE tracked_devices.id = location_history.device_id 
    AND tracked_devices.user_id = auth.uid()
  )
);

-- Enable realtime for location history
ALTER PUBLICATION supabase_realtime ADD TABLE public.location_history;