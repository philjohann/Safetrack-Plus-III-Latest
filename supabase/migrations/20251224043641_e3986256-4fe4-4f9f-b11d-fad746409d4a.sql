-- Create a function to recalculate and sync a user's balance based on transactions
CREATE OR REPLACE FUNCTION public.recalculate_user_balance(target_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  calculated_balance NUMERIC;
  max_balance NUMERIC := 1000;
BEGIN
  -- Calculate balance from transactions
  SELECT COALESCE(SUM(
    CASE 
      WHEN type IN ('signup_bonus', 'referral_bonus', 'top_up', 'credit') THEN amount
      WHEN type IN ('deduction', 'inquiry') THEN -amount
      ELSE 0
    END
  ), 0)
  INTO calculated_balance
  FROM public.transactions
  WHERE user_id = target_user_id AND status = 'completed';
  
  -- Cap at max_balance
  calculated_balance := LEAST(GREATEST(calculated_balance, 0), max_balance);
  
  -- Update the profile
  UPDATE public.profiles 
  SET balance = calculated_balance, updated_at = now()
  WHERE id = target_user_id;
  
  RETURN calculated_balance;
END;
$$;

-- Create a function to sync all user balances (admin only)
CREATE OR REPLACE FUNCTION public.sync_all_user_balances()
RETURNS TABLE(user_id UUID, email TEXT, old_balance NUMERIC, new_balance NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  profile_record RECORD;
  new_bal NUMERIC;
BEGIN
  FOR profile_record IN SELECT p.id, p.email, p.balance FROM public.profiles p LOOP
    new_bal := public.recalculate_user_balance(profile_record.id);
    
    RETURN QUERY SELECT profile_record.id, profile_record.email, profile_record.balance, new_bal;
  END LOOP;
END;
$$;