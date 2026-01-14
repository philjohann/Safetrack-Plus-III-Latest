-- Create a function to update user balance when payment is approved
CREATE OR REPLACE FUNCTION public.handle_payment_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_balance NUMERIC;
  new_balance NUMERIC;
  max_balance NUMERIC := 1000;
BEGIN
  -- Only proceed if status changed to 'approved'
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    -- Get current balance
    SELECT balance INTO current_balance FROM public.profiles WHERE id = NEW.user_id;
    
    -- Calculate new balance (capped at max_balance)
    new_balance := LEAST(current_balance + NEW.amount, max_balance);
    
    -- Update the user's balance
    UPDATE public.profiles 
    SET balance = new_balance, updated_at = now() 
    WHERE id = NEW.user_id;
    
    -- Record the transaction
    INSERT INTO public.transactions (user_id, type, amount, description, payment_method, payment_reference, status)
    VALUES (
      NEW.user_id, 
      'top_up', 
      NEW.amount, 
      'Top-up via ' || NEW.payment_method,
      NEW.payment_method,
      NEW.reference_number,
      'completed'
    );
    
    -- Create a notification for the user
    INSERT INTO public.user_notifications (user_id, title, message, type)
    VALUES (
      NEW.user_id,
      'Payment Approved!',
      'Your top-up of ₱' || NEW.amount || ' has been approved. Your new balance is ₱' || new_balance || '.',
      'success'
    );
  END IF;
  
  -- Handle rejection notification
  IF NEW.status = 'rejected' AND (OLD.status IS NULL OR OLD.status != 'rejected') THEN
    INSERT INTO public.user_notifications (user_id, title, message, type)
    VALUES (
      NEW.user_id,
      'Payment Rejected',
      'Your top-up of ₱' || NEW.amount || ' was rejected. Reason: ' || COALESCE(NEW.rejection_reason, 'No reason provided'),
      'error'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_payment_status_change ON public.payment_submissions;

-- Create trigger to fire on payment status updates
CREATE TRIGGER on_payment_status_change
  AFTER UPDATE OF status ON public.payment_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_payment_approval();