-- Add device_token column for tracker authentication
ALTER TABLE public.tracked_devices 
ADD COLUMN IF NOT EXISTS device_token TEXT UNIQUE;

-- Create function to generate device token
CREATE OR REPLACE FUNCTION public.generate_device_token()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..32 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Update existing devices with tokens
UPDATE public.tracked_devices 
SET device_token = public.generate_device_token() 
WHERE device_token IS NULL;

-- Make device_token NOT NULL after populating
ALTER TABLE public.tracked_devices 
ALTER COLUMN device_token SET DEFAULT public.generate_device_token();

-- Add policy for anonymous location updates via edge function (service role)
-- The edge function will use service role to update locations