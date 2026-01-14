-- Update handle_new_user to NOT credit referral bonus immediately
-- Instead, just record the referral with bonus_credited = false
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ref_code TEXT;
  referrer_profile_id UUID;
BEGIN
  -- Generate unique referral code
  LOOP
    ref_code := generate_referral_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = ref_code);
  END LOOP;

  -- Check if referred by someone
  IF NEW.raw_user_meta_data ->> 'referred_by' IS NOT NULL THEN
    SELECT id INTO referrer_profile_id FROM public.profiles WHERE referral_code = NEW.raw_user_meta_data ->> 'referred_by';
  END IF;

  -- Insert profile with signup bonus
  INSERT INTO public.profiles (id, email, full_name, balance, referral_code, referred_by)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    100, -- Signup bonus
    ref_code,
    referrer_profile_id
  );

  -- Record signup bonus transaction
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (NEW.id, 'signup_bonus', 100, 'Welcome bonus');

  -- If referred, record the referral but DON'T credit bonus yet (wait for email confirmation)
  IF referrer_profile_id IS NOT NULL THEN
    -- Check referrer hasn't exceeded 30 referrals
    IF (SELECT COUNT(*) FROM public.referrals WHERE referrer_id = referrer_profile_id) < 30 THEN
      -- Record referral with bonus_credited = false (will be credited after email confirmation)
      INSERT INTO public.referrals (referrer_id, referred_id, bonus_credited)
      VALUES (referrer_profile_id, NEW.id, false);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create function to credit pending referral bonus after email confirmation
CREATE OR REPLACE FUNCTION public.credit_pending_referral_bonus(referred_user_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  referral_record RECORD;
  referrer_current_balance NUMERIC;
  new_referrer_balance NUMERIC;
  max_balance NUMERIC := 1000;
  is_email_confirmed BOOLEAN;
BEGIN
  -- Check if user's email is confirmed by checking auth.users
  SELECT (email_confirmed_at IS NOT NULL) INTO is_email_confirmed
  FROM auth.users
  WHERE id = referred_user_id;

  IF NOT is_email_confirmed THEN
    RETURN jsonb_build_object('success', false, 'reason', 'email_not_confirmed');
  END IF;

  -- Find pending referral for this user
  SELECT r.*, p.id as referrer_profile_id
  INTO referral_record
  FROM public.referrals r
  JOIN public.profiles p ON p.id = r.referrer_id
  WHERE r.referred_id = referred_user_id
    AND r.bonus_credited = false;

  IF referral_record IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'no_pending_referral');
  END IF;

  -- Get referrer's current balance
  SELECT balance INTO referrer_current_balance
  FROM public.profiles
  WHERE id = referral_record.referrer_id;

  -- Calculate new balance (capped at max_balance)
  new_referrer_balance := LEAST(referrer_current_balance + 15, max_balance);

  -- Credit the referrer
  UPDATE public.profiles
  SET balance = new_referrer_balance, updated_at = now()
  WHERE id = referral_record.referrer_id;

  -- Mark referral as credited
  UPDATE public.referrals
  SET bonus_credited = true
  WHERE id = referral_record.id;

  -- Record the transaction
  INSERT INTO public.transactions (user_id, type, amount, description, status)
  VALUES (referral_record.referrer_id, 'referral_bonus', 15, 'Referral bonus - email verified', 'completed');

  -- Notify the referrer
  INSERT INTO public.user_notifications (user_id, title, message, type)
  VALUES (
    referral_record.referrer_id,
    'Referral Bonus Credited!',
    'Your referral has verified their email. ₱15 has been added to your balance!',
    'success'
  );

  RETURN jsonb_build_object('success', true, 'bonus_amount', 15);
END;
$$;