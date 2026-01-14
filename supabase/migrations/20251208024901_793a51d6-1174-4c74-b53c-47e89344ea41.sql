-- Add relationship column to tracked_devices table
ALTER TABLE public.tracked_devices 
ADD COLUMN relationship text DEFAULT 'family';

-- Add a check constraint for valid relationship values
ALTER TABLE public.tracked_devices 
ADD CONSTRAINT valid_relationship 
CHECK (relationship IN ('family', 'classmate', 'co-worker', 'church mate', 'friends', 'tour group'));