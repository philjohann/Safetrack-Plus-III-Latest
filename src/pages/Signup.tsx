import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Eye, EyeOff, Gift, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { generateDeviceFingerprint, collectDeviceInfo } from '@/utils/deviceFingerprint';
import { supabase } from '@/integrations/supabase/client';

const Signup = () => {
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref') || '';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    referralCode: referralCode,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deviceBlocked, setDeviceBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const navigate = useNavigate();
  const { signUp, user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Check device fingerprint on mount
  useEffect(() => {
    const checkDevice = async () => {
      try {
        const fp = await generateDeviceFingerprint();
        setFingerprint(fp);
        
        const { data, error } = await supabase.functions.invoke('check-device-fingerprint', {
          body: { fingerprint: fp, action: 'check' }
        });

        if (error) {
          console.error('Error checking device:', error);
          return;
        }

        if (data && !data.allowed) {
          setDeviceBlocked(true);
          setBlockReason(data.reason || 'This device has already been used to create an account.');
        }
      } catch (error) {
        console.error('Error generating fingerprint:', error);
      }
    };

    checkDevice();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if device is blocked
    if (deviceBlocked) {
      toast({
        title: "Signup blocked",
        description: blockReason,
        variant: "destructive",
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure your passwords match.",
        variant: "destructive",
      });
      return;
    }

    if (formData.password.length < 8) {
      toast({
        title: "Password too short",
        description: "Password must be at least 8 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    // Double-check fingerprint before signup
    if (fingerprint) {
      try {
        const { data: checkData } = await supabase.functions.invoke('check-device-fingerprint', {
          body: { fingerprint, action: 'check' }
        });

        if (checkData && !checkData.allowed) {
          setDeviceBlocked(true);
          setBlockReason(checkData.reason);
          setIsLoading(false);
          toast({
            title: "Signup blocked",
            description: checkData.reason,
            variant: "destructive",
          });
          return;
        }
      } catch (error) {
        console.error('Error re-checking device:', error);
      }
    }

    const { error, data: signUpData } = await signUp(
      formData.email, 
      formData.password, 
      formData.name,
      formData.referralCode || undefined
    );

    if (error) {
      setIsLoading(false);
      let message = error.message;
      if (error.message.includes('already registered')) {
        message = "This email is already registered. Please sign in instead.";
      }
      toast({
        title: "Signup failed",
        description: message,
        variant: "destructive",
      });
      return;
    }

    // Register device fingerprint after successful signup
    if (fingerprint && signUpData?.user?.id) {
      try {
        const deviceInfo = collectDeviceInfo();
        await supabase.functions.invoke('check-device-fingerprint', {
          body: { 
            fingerprint, 
            action: 'register', 
            userId: signUpData.user.id,
            deviceInfo 
          }
        });
        console.log('Device fingerprint registered successfully');
      } catch (error) {
        console.error('Error registering device fingerprint:', error);
        // Don't block signup if fingerprint registration fails
      }
    }

    setIsLoading(false);

    toast({
      title: "Verify your email",
      description: "We've sent a verification link to your email. Please check your inbox and click the link to activate your account.",
    });
    navigate('/login?verified=pending');
  };

  return (
    <div className="min-h-screen bg-gradient-hero overflow-x-hidden">
      <Header />
      
      <main className="flex items-center justify-center min-h-screen pt-24 pb-10 px-5 sm:px-6">
        <Card className="w-full max-w-md animate-scale-in">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
                <MapPin className="h-7 w-7 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>
              Start tracking your loved ones today
            </CardDescription>
            {referralCode && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <Badge variant="success" className="gap-1">
                  <Gift className="h-3 w-3" />
                  ₱100 Welcome Bonus + ₱15 Referral!
                </Badge>
              </div>
            )}
          </CardHeader>

          <CardContent>
            {deviceBlocked && (
              <div className="mb-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-destructive">Signup Blocked</p>
                    <p className="text-sm text-muted-foreground mt-1">{blockReason}</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      If you believe this is an error, please{' '}
                      <Link to="/contact" className="text-primary hover:underline">contact support</Link>.
                    </p>
                  </div>
                </div>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Juan Dela Cruz"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+63 917 123 4567"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="referralCode">Referral Code (Optional)</Label>
                <Input
                  id="referralCode"
                  name="referralCode"
                  placeholder="STXXXXXX"
                  value={formData.referralCode}
                  onChange={handleChange}
                />
              </div>

              <Button 
                variant="hero" 
                className="w-full" 
                size="lg" 
                disabled={isLoading || deviceBlocked}
              >
                {isLoading ? 'Creating account...' : deviceBlocked ? 'Signup Blocked' : 'Create Account'}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                By signing up, you agree to our{' '}
                <Link to="#" className="text-primary hover:underline">Terms of Service</Link>
                {' '}and{' '}
                <Link to="#" className="text-primary hover:underline">Privacy Policy</Link>
              </p>
            </form>

            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">Already have an account? </span>
              <Link to="/login" className="text-primary font-semibold hover:underline">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Signup;
