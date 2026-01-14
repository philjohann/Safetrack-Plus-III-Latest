-- Add RLS policy for admins to view all profiles
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Add RLS policy for admins to view all transactions
CREATE POLICY "Admins can view all transactions" 
ON public.transactions 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Add RLS policy for admins to view all tracked devices
CREATE POLICY "Admins can view all devices" 
ON public.tracked_devices 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Add RLS policy for admins to view all referrals
CREATE POLICY "Admins can view all referrals" 
ON public.referrals 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));