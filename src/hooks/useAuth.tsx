import { useState, useEffect, createContext, useContext, ReactNode, useCallback, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';

// Sound effect functions
const playSuccessSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Pleasant ascending chime
    oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
    oscillator.frequency.setValueAtTime(1046.50, audioContext.currentTime + 0.3); // C6
    
    gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (e) {
    console.log('Audio not available');
  }
};

const playDeductSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Simple notification blip
    oscillator.frequency.setValueAtTime(440, audioContext.currentTime); // A4
    oscillator.frequency.setValueAtTime(349.23, audioContext.currentTime + 0.1); // F4
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch (e) {
    console.log('Audio not available');
  }
};

const triggerConfetti = () => {
  // Fire confetti from both sides
  const duration = 2000;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#fbbf24']
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#fbbf24']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  
  frame();
};

interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  balance: number;
  referral_code: string | null;
  referred_by: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, referredBy?: string) => Promise<{ data: { user: User | null; session: Session | null } | null; error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    return data as Profile | null;
  }, []);

  // Check and credit pending referral bonus after email verification
  const checkAndCreditReferralBonus = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase.rpc('credit_pending_referral_bonus', {
        referred_user_id: userId
      });

      if (error) {
        console.error('Error checking referral bonus:', error);
        return;
      }

      // Cast the result to access properties
      const result = data as { success?: boolean; bonus_amount?: number; referrer_id?: string } | null;
      if (result?.success && result.referrer_id) {
        console.log('Referral bonus credited successfully, sending email notification');
        
        // Fetch referrer and referred user info for email
        const [referrerResult, referredResult] = await Promise.all([
          supabase.from('profiles').select('email, full_name').eq('id', result.referrer_id).single(),
          supabase.from('profiles').select('full_name').eq('id', userId).single()
        ]);

        if (referrerResult.data?.email) {
          // Send email notification to referrer
          supabase.functions.invoke('send-referral-bonus-email', {
            body: {
              referrerEmail: referrerResult.data.email,
              referrerName: referrerResult.data.full_name || '',
              referredName: referredResult.data?.full_name || 'A new user',
              bonusAmount: result.bonus_amount || 15
            }
          }).then(({ error: emailError }) => {
            if (emailError) {
              console.error('Error sending referral bonus email:', emailError);
            } else {
              console.log('Referral bonus email sent successfully');
            }
          });
        }
      }
    } catch (err) {
      console.error('Error in referral bonus check:', err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      const profileData = await fetchProfile(user.id);
      if (profileData) {
        setProfile(profileData);
      }
    }
  }, [user, fetchProfile]);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer profile fetch with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(setProfile);
            // Check for pending referral bonus on login/token refresh
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
              checkAndCreditReferralBonus(session.user.id);
            }
          }, 0);
        } else {
          setProfile(null);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id).then((profileData) => {
          setProfile(profileData);
          setLoading(false);
        });
        // Also check referral bonus on initial load
        checkAndCreditReferralBonus(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile, checkAndCreditReferralBonus]);

  // Real-time subscription for profile/balance updates at the auth level
  useEffect(() => {
    if (!user) return;

    const profileChannel = supabase
      .channel(`auth-profile-realtime-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`
        },
        (payload) => {
          console.log('Auth context: Real-time profile update:', payload);
          const newProfile = payload.new as Profile;
          const oldProfile = payload.old as Partial<Profile>;
          
          // Check if balance changed and show appropriate toast with effects
          if (oldProfile.balance !== undefined && newProfile.balance !== oldProfile.balance) {
            const balanceChange = newProfile.balance - (oldProfile.balance || 0);
            if (balanceChange > 0) {
              // Payment approved - celebrate!
              playSuccessSound();
              triggerConfetti();
              toast({
                title: "🎉 Payment Approved!",
                description: `₱${balanceChange.toFixed(2)} has been added. New balance: ₱${newProfile.balance.toFixed(2)}`,
              });
            } else if (balanceChange < 0) {
              playDeductSound();
              toast({
                title: "Balance Updated",
                description: `₱${Math.abs(balanceChange).toFixed(2)} deducted. Balance: ₱${newProfile.balance.toFixed(2)}`,
              });
            }
          }
          
          setProfile(newProfile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profileChannel);
    };
  }, [user]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string, referredBy?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          referred_by: referredBy || null,
        },
      },
    });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      profile, 
      loading, 
      signIn, 
      signUp, 
      signOut,
      refreshProfile 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
