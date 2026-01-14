-- Enable full replica identity for real-time updates on profiles table
ALTER TABLE public.profiles REPLICA IDENTITY FULL;

-- Add profiles table to real-time publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;