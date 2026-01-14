-- Create table to store device fingerprints
CREATE TABLE public.device_fingerprints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  fingerprint_hash TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  device_info JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(fingerprint_hash)
);

-- Enable RLS
ALTER TABLE public.device_fingerprints ENABLE ROW LEVEL SECURITY;

-- Only admins can view fingerprints (for auditing)
CREATE POLICY "Admins can view all fingerprints"
ON public.device_fingerprints
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Service role can insert (via edge function)
-- No user-facing insert policy needed since edge function uses service role

-- Create index for fast lookups
CREATE INDEX idx_device_fingerprints_hash ON public.device_fingerprints(fingerprint_hash);
CREATE INDEX idx_device_fingerprints_user ON public.device_fingerprints(user_id);