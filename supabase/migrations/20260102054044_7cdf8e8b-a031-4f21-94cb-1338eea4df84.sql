-- Update credit_pending_referral_bonus to return referrer_id for email notification
CREATE OR REPLACE FUNCTION public.credit_pending_referral_bonus(referred_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- Notify the referrer (in-app notification)
  INSERT INTO public.user_notifications (user_id, title, message, type)
  VALUES (
    referral_record.referrer_id,
    'Referral Bonus Credited!',
    'Your referral has verified their email. ₱15 has been added to your balance!',
    'success'
  );

  -- Return referrer_id so the frontend can send email notification
  RETURN jsonb_build_object('success', true, 'bonus_amount', 15, 'referrer_id', referral_record.referrer_id);
END;
$function$;