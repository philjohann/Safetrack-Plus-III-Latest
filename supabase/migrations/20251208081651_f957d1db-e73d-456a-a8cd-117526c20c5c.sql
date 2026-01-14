-- Drop the old constraint and create a new one with admin_adjustment type
ALTER TABLE public.transactions DROP CONSTRAINT transactions_type_check;

ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check 
CHECK (type = ANY (ARRAY['top_up'::text, 'inquiry'::text, 'referral_bonus'::text, 'signup_bonus'::text, 'admin_adjustment'::text]));