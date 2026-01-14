-- Allow admins to delete device fingerprints (for unblocking devices)
CREATE POLICY "Admins can delete fingerprints"
ON public.device_fingerprints
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));