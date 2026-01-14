import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { TrackedDeviceCard } from '@/components/dashboard/TrackedDeviceCard';
import { ReferralCard } from '@/components/dashboard/ReferralCard';
import { TopUpModal } from '@/components/dashboard/TopUpModal';
import { AddDeviceModal } from '@/components/dashboard/AddDeviceModal';
import { GeofenceSettingsModal } from '@/components/dashboard/GeofenceSettingsModal';
import { ShareQRModal } from '@/components/dashboard/ShareQRModal';
import { LocationHistoryModal } from '@/components/dashboard/LocationHistoryModal';
import { DeviceDetailsModal } from '@/components/dashboard/DeviceDetailsModal';
import { PaymentSubmissionsCard } from '@/components/dashboard/PaymentSubmissionsCard';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { TransactionHistoryCard } from '@/components/dashboard/TransactionHistoryCard';

import { MapView } from '@/components/dashboard/MapView';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Plus, History, MapPin, Users, Loader2, QrCode, Settings } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { TrackedDevice as TrackedDeviceType } from '@/types';
import { useGeofenceNotifications } from '@/hooks/useGeofenceNotifications';

// Mapbox public token
const MAPBOX_TOKEN = 'pk.eyJ1IjoicGhpbGpvaGFubjIiLCJhIjoiY21pc2xwOXo1MTUwNzNmcHc5ZjFsNjJtayJ9.akbl7hWvfPDT2KQYClvpTA';

interface TrackedDevice {
  id: string;
  device_name: string;
  phone_number: string;
  device_token: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  last_location_name: string | null;
  last_updated: string | null;
  is_active: boolean;
  geofence_center_lat: number | null;
  geofence_center_lng: number | null;
  geofence_radius_km: number | null;
  relationship: string | null;
  // Device info fields
  device_brand: string | null;
  device_model: string | null;
  device_os: string | null;
  device_os_version: string | null;
  device_browser: string | null;
  device_type: string | null;
  battery_level: number | null;
  battery_charging: boolean | null;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  created_at: string;
}

interface Referral {
  id: string;
  referred_id: string;
  bonus_credited: boolean;
  created_at: string;
  referred_email?: string;
  referred_name?: string;
}

const Dashboard = () => {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [devices, setDevices] = useState<TrackedDevice[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [locationHistory, setLocationHistory] = useState<Array<{
    id: string;
    device_id: string;
    latitude: number;
    longitude: number;
    recorded_at: string;
  }>>([]);
  const [selectedDevice, setSelectedDevice] = useState<TrackedDevice | null>(null);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);
  const [isGeofenceOpen, setIsGeofenceOpen] = useState(false);
  const [geofenceDevice, setGeofenceDevice] = useState<TrackedDevice | null>(null);
  const [isShareQROpen, setIsShareQROpen] = useState(false);
  const [shareDevice, setShareDevice] = useState<TrackedDevice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyDevice, setHistoryDevice] = useState<TrackedDevice | null>(null);
  const [deviceHistory, setDeviceHistory] = useState<Array<{
    id: string;
    latitude: number;
    longitude: number;
    location_name: string | null;
    recorded_at: string;
  }>>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isDeviceDetailsOpen, setIsDeviceDetailsOpen] = useState(false);
  const [detailsDevice, setDetailsDevice] = useState<TrackedDeviceType | null>(null);

  // Geofence push notifications
  const { checkAllDevices } = useGeofenceNotifications(user?.id);

  // Check for payment status in URL
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    if (paymentStatus === 'success') {
      toast({
        title: "Payment successful!",
        description: "Your balance has been updated.",
      });
      refreshProfile();
      // Remove query param
      window.history.replaceState({}, '', '/dashboard');
    } else if (paymentStatus === 'failed') {
      toast({
        title: "Payment failed",
        description: "Your payment was not completed. Please try again.",
        variant: "destructive",
      });
      window.history.replaceState({}, '', '/dashboard');
    }
  }, [searchParams, refreshProfile]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  // Fetch user data
  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setIsLoading(true);

      // Fetch devices
      const { data: devicesData } = await supabase
        .from('tracked_devices')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (devicesData) {
        setDevices(devicesData);
        // Check geofences for all devices on load
        checkAllDevices(devicesData);

        // Fetch location history for all devices (last 24 hours)
        const deviceIds = devicesData.map(d => d.id);
        if (deviceIds.length > 0) {
          const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
          const { data: historyData } = await supabase
            .from('location_history')
            .select('*')
            .in('device_id', deviceIds)
            .gte('recorded_at', twentyFourHoursAgo)
            .order('recorded_at', { ascending: true });
          
          if (historyData) setLocationHistory(historyData);
        }
      }

      // Fetch transactions
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (txData) setTransactions(txData);

      // Fetch referrals with referred user details
      const { data: refData } = await supabase
        .from('referrals')
        .select('id, referred_id, bonus_credited, created_at')
        .eq('referrer_id', user.id)
        .order('created_at', { ascending: false });

      if (refData && refData.length > 0) {
        // Fetch profile info for referred users
        const referredIds = refData.map(r => r.referred_id);
        const { data: referredProfiles } = await supabase
          .from('profiles')
          .select('id, email, full_name')
          .in('id', referredIds);

        const profileMap = new Map(referredProfiles?.map(p => [p.id, p]) || []);
        
        const enrichedReferrals: Referral[] = refData.map(r => ({
          id: r.id,
          referred_id: r.referred_id,
          bonus_credited: r.bonus_credited ?? false,
          created_at: r.created_at,
          referred_email: profileMap.get(r.referred_id)?.email || undefined,
          referred_name: profileMap.get(r.referred_id)?.full_name || undefined,
        }));
        
        setReferrals(enrichedReferrals);
      } else {
        setReferrals([]);
      }

      setIsLoading(false);
    };

    fetchData();
  }, [user, checkAllDevices]);

  // Real-time subscription for device location updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('tracked-devices-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tracked_devices',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('Real-time device update:', payload);
          const updatedDevice = payload.new as TrackedDevice;
          
          setDevices(prev => prev.map(d => 
            d.id === updatedDevice.id ? updatedDevice : d
          ));

          // Check geofence for updated device
          checkAllDevices([updatedDevice]);

          toast({
            title: "Location Updated",
            description: `${updatedDevice.device_name}'s location was updated.`,
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'location_history'
        },
        (payload) => {
          console.log('New location history:', payload);
          const newHistory = payload.new as {
            id: string;
            device_id: string;
            latitude: number;
            longitude: number;
            recorded_at: string;
          };
          
          // Only add if it's for one of our devices
          if (devices.some(d => d.id === newHistory.device_id)) {
            setLocationHistory(prev => [...prev, newHistory]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, devices, checkAllDevices]);

  // Note: Real-time profile/balance updates are now handled globally in useAuth

  const [locatingDeviceId, setLocatingDeviceId] = useState<string | null>(null);
  const [highlightedDeviceId, setHighlightedDeviceId] = useState<string | null>(null);

  const handleLocate = async (device: TrackedDevice) => {
    if (!profile || profile.balance < 1.5) {
      toast({
        title: "Insufficient Balance",
        description: "Please top up your account to locate devices.",
        variant: "destructive",
      });
      return;
    }

    setLocatingDeviceId(device.id);

    // Show connecting popup
    toast({
      title: "Connecting to Tracker...",
      description: `Establishing connection with ${device.device_name}'s device.`,
    });

    // Simulate connection attempt (in real app, this would check if tracker is responding)
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Check if device is active (has been updated recently)
    const lastUpdate = device.last_updated ? new Date(device.last_updated) : null;
    const isRecentlyActive = lastUpdate && (Date.now() - lastUpdate.getTime()) < 5 * 60 * 1000; // 5 minutes

    // For demo, simulate 80% success rate or use is_active status
    const connectionSuccess = device.is_active || Math.random() > 0.2;

    if (!connectionSuccess) {
      setLocatingDeviceId(null);
      toast({
        title: "Connection Failed",
        description: `Unable to reach ${device.device_name}'s tracker. The device may be offline or out of range.`,
        variant: "destructive",
      });
      return;
    }

    // Connection successful - show success popup
    toast({
      title: "✓ Tracker Connected",
      description: `Successfully connected to ${device.device_name}. Fetching real-time location...`,
    });

    // Deduct balance
    const newBalance = Number(profile.balance) - 0.99;
    const { error: balanceError } = await supabase
      .from('profiles')
      .update({ balance: newBalance })
      .eq('id', user!.id);

    if (balanceError) {
      setLocatingDeviceId(null);
      toast({
        title: "Error",
        description: "Failed to process inquiry.",
        variant: "destructive",
      });
      return;
    }

    // Record transaction
    await supabase.from('transactions').insert({
      user_id: user!.id,
      type: 'inquiry',
      amount: -0.99,
      description: `Location inquiry: ${device.device_name}`,
    });

    // Fetch the latest device location from the database (the tracker app updates this)
    const { data: latestDevice, error: fetchError } = await supabase
      .from('tracked_devices')
      .select('*')
      .eq('id', device.id)
      .single();

    if (fetchError || !latestDevice) {
      setLocatingDeviceId(null);
      toast({
        title: "Error",
        description: "Failed to fetch device location.",
        variant: "destructive",
      });
      return;
    }

    // Check if device has a valid location
    if (!latestDevice.last_latitude || !latestDevice.last_longitude) {
      setLocatingDeviceId(null);
      toast({
        title: "No Location Data",
        description: `${device.device_name}'s tracker hasn't reported a location yet. Make sure the tracker app is installed and running.`,
        variant: "destructive",
      });
      return;
    }

    // Record location history for this inquiry
    await supabase.from('location_history').insert({
      device_id: device.id,
      latitude: latestDevice.last_latitude,
      longitude: latestDevice.last_longitude,
      location_name: latestDevice.last_location_name || 'Unknown location',
    });

    // Set selected device to focus map on the ACTUAL location
    setSelectedDevice(latestDevice);
    refreshProfile();
    
    // Refresh devices list and put the located device at the top
    const { data } = await supabase
      .from('tracked_devices')
      .select('*')
      .eq('user_id', user!.id);
    if (data) {
      // Sort to put the located device at the top
      const sortedDevices = data.sort((a, b) => {
        if (a.id === device.id) return -1;
        if (b.id === device.id) return 1;
        return 0;
      });
      setDevices(sortedDevices);
    }

    // Refresh location history
    const deviceIds = devices.map(d => d.id);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: historyData } = await supabase
      .from('location_history')
      .select('*')
      .in('device_id', deviceIds)
      .gte('recorded_at', twentyFourHoursAgo)
      .order('recorded_at', { ascending: true });
    if (historyData) setLocationHistory(historyData);

    // Check geofence status
    const hasGeofence = latestDevice.geofence_center_lat && latestDevice.geofence_center_lng && latestDevice.geofence_radius_km;
    let geofenceStatus = '';
    
    if (hasGeofence) {
      const distance = calculateDistance(
        Number(latestDevice.last_latitude), 
        Number(latestDevice.last_longitude),
        Number(latestDevice.geofence_center_lat),
        Number(latestDevice.geofence_center_lng)
      );
      const isInsideGeofence = distance <= Number(latestDevice.geofence_radius_km);
      geofenceStatus = isInsideGeofence 
        ? ' ✓ Device is within the safe zone.'
        : ' ⚠️ Device is OUTSIDE the geofence!';
    }

    const locationName = latestDevice.last_location_name || 'Unknown location';
    
    // Play success sound effect
    const playSuccessSound = () => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // A5
      oscillator.frequency.setValueAtTime(1108.73, audioContext.currentTime + 0.1); // C#6
      oscillator.frequency.setValueAtTime(1318.51, audioContext.currentTime + 0.2); // E6
      
      gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.4);
    };
    
    try {
      playSuccessSound();
    } catch (e) {
      // Ignore audio errors
    }
    
    toast({
      title: "📍 Location Found",
      description: `${device.device_name} located at ${locationName}. ₱0.99 deducted.${geofenceStatus}`,
    });

    // Focus the live map on the located device (no modal)
    setSelectedDevice(latestDevice);

    setLocatingDeviceId(null);
    
    // Highlight the located device for 3 seconds
    setHighlightedDeviceId(device.id);
    setTimeout(() => setHighlightedDeviceId(null), 3000);
  };

  // Helper function to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleDeleteDevice = async (deviceId: string) => {
    const { error } = await supabase
      .from('tracked_devices')
      .delete()
      .eq('id', deviceId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete device.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Device Removed",
      description: "The device has been removed from your tracked devices.",
    });

    // Refresh devices
    const { data } = await supabase
      .from('tracked_devices')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    if (data) setDevices(data);
  };

  const handleToggleActive = async (deviceId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('tracked_devices')
      .update({ is_active: isActive })
      .eq('id', deviceId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update device status.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: isActive ? "Tracking Enabled" : "Tracking Disabled",
      description: `Device tracking has been ${isActive ? 'enabled' : 'disabled'}.`,
    });

    // Refresh devices
    refreshDevices();
  };

  const handleGeofenceSettings = (device: TrackedDeviceType) => {
    const dbDevice = devices.find(d => d.id === device.id);
    if (dbDevice) {
      setGeofenceDevice(dbDevice);
      setIsGeofenceOpen(true);
    }
  };

  const handleViewHistory = (device: TrackedDevice) => {
    setHistoryDevice(device);
    setDeviceHistory([]);
    setIsHistoryOpen(true);
  };

  const fetchDeviceHistory = async () => {
    if (!historyDevice || !user || !profile) return;
    
    const historyCost = 1.90;
    if (profile.balance < historyCost) {
      toast({
        title: "Insufficient Balance",
        description: "Please top up your account to view location history.",
        variant: "destructive",
      });
      return;
    }

    setIsLoadingHistory(true);

    try {
      // Deduct balance
      const newBalance = Number(profile.balance) - historyCost;
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', user.id);

      if (balanceError) throw balanceError;

      // Record transaction
      await supabase.from('transactions').insert({
        user_id: user.id,
        type: 'history_inquiry',
        amount: -historyCost,
        description: `Location history: ${historyDevice.device_name} (12 hours)`,
      });

      // Fetch location history for last 12 hours
      const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
      
      const { data: history, error: historyError } = await supabase
        .from('location_history')
        .select('*')
        .eq('device_id', historyDevice.id)
        .gte('recorded_at', twelveHoursAgo)
        .order('recorded_at', { ascending: false });

      if (historyError) throw historyError;

      // Filter to 30-minute intervals
      const filteredHistory: typeof history = [];
      let lastIncludedTime: number | null = null;

      for (const entry of history || []) {
        const entryTime = new Date(entry.recorded_at).getTime();
        if (lastIncludedTime === null || lastIncludedTime - entryTime >= 30 * 60 * 1000) {
          filteredHistory.push(entry);
          lastIncludedTime = entryTime;
        }
      }

      setDeviceHistory(filteredHistory);
      refreshProfile();

      toast({
        title: "History Retrieved",
        description: `Found ${filteredHistory.length} location entries. ₱${historyCost.toFixed(2)} deducted.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch location history.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const refreshDevices = async () => {
    const { data } = await supabase
      .from('tracked_devices')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    if (data) setDevices(data);
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !profile) {
    return null;
  }

  const referralCredits = referrals.length * 15;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden w-full max-w-full">
      <Header />
      
      <main className="pt-16 pb-6 w-full">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
          {/* Welcome */}
          <div className="mb-4 sm:mb-6">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold mb-0.5 sm:mb-1">
              Welcome, {profile.full_name?.split(' ')[0] || 'User'}!
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Monitor your family and friends in real-time.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
            {/* Left Column - Balance & Referrals */}
            <div className="order-2 lg:order-1 space-y-3 sm:space-y-4">
              <BalanceCard
                balance={Number(profile.balance)}
                maxBalance={1000}
                onTopUp={() => setIsTopUpOpen(true)}
              />

              {/* Transaction History */}
              <TransactionHistoryCard transactions={transactions} />

              {referrals.length < 30 && (
                <ReferralCard
                  referralCode={profile.referral_code || ''}
                  referralsUsed={referrals.length}
                  maxReferrals={30}
                  totalCreditsEarned={referralCredits}
                  referrals={referrals}
                />
              )}

              {/* Payment History */}
              <PaymentSubmissionsCard userId={user.id} />
            </div>

            {/* Middle Column - Map & Devices (shown first on mobile) */}
            <div className="order-1 lg:order-2 lg:col-span-2 space-y-3 sm:space-y-4">
              {/* Map */}
              <Card className="overflow-hidden w-full">
                <CardHeader className="flex flex-row items-center justify-between p-3 sm:p-4">
                  <CardTitle className="flex items-center gap-1.5 text-sm sm:text-base lg:text-lg">
                    <MapPin className="h-4 w-4 text-primary" />
                    Live Map
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {selectedDevice && (
                      <>
                        <Badge variant="success" className="text-[10px] sm:text-xs max-w-[100px] sm:max-w-none truncate">
                          {selectedDevice.device_name}
                        </Badge>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            setGeofenceDevice(selectedDevice);
                            setIsGeofenceOpen(true);
                          }}
                          className="h-7 px-2 text-xs"
                        >
                          <Settings className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-[200px] sm:h-[280px] lg:h-[360px] w-full">
                    <MapView 
                      devices={devices} 
                      selectedDevice={selectedDevice}
                      mapboxToken={MAPBOX_TOKEN}
                      locationHistory={locationHistory}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Tracked Devices */}
              <div className="w-full">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-primary" />
                    <h2 className="text-sm sm:text-base lg:text-lg font-display font-bold">Tracked Devices</h2>
                    <Badge variant="secondary" className="text-[10px] sm:text-xs">
                      {devices.length}/16
                    </Badge>
                  </div>
                  <div className="flex gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => setIsShareQROpen(true)} className="h-7 px-2 text-xs">
                      <QrCode className="h-3 w-3" />
                    </Button>
                    {devices.length < 16 && (
                      <Button variant="outline" size="sm" onClick={() => setIsAddDeviceOpen(true)} className="h-7 px-2 text-xs">
                        <Plus className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>

                {devices.length === 0 ? (
                  <Card className="p-4 sm:p-6 text-center">
                    <Users className="h-8 w-8 sm:h-10 sm:w-10 mx-auto text-muted-foreground mb-2 sm:mb-3" />
                    <p className="text-xs sm:text-sm text-muted-foreground mb-3">No devices tracked yet</p>
                    <Button variant="outline" size="sm" onClick={() => setIsAddDeviceOpen(true)}>
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      Add Your First Device
                    </Button>
                  </Card>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {devices.map((device) => (
                      <TrackedDeviceCard
                        isLocating={locatingDeviceId === device.id}
                        isHighlighted={highlightedDeviceId === device.id}
                        key={device.id}
                        device={{
                          id: device.id,
                          name: device.device_name,
                          phoneNumber: device.phone_number,
                          relationship: device.relationship || 'family',
                          deviceToken: device.device_token || undefined,
                          lastLocation: {
                            lat: device.last_latitude || 0,
                            lng: device.last_longitude || 0,
                            address: device.last_location_name || 'Unknown',
                            timestamp: device.last_updated ? new Date(device.last_updated) : new Date(),
                          },
                          isOnline: device.is_active,
                          geofence: {
                            enabled: !!(device.geofence_center_lat && device.geofence_center_lng),
                            centerLat: device.geofence_center_lat || 0,
                            centerLng: device.geofence_center_lng || 0,
                            radiusKm: device.geofence_radius_km || 1,
                          },
                          // Device info
                          deviceBrand: device.device_brand || undefined,
                          deviceModel: device.device_model || undefined,
                          deviceOs: device.device_os || undefined,
                          deviceOsVersion: device.device_os_version || undefined,
                          deviceBrowser: device.device_browser || undefined,
                          deviceType: device.device_type || undefined,
                          batteryLevel: device.battery_level ?? undefined,
                          batteryCharging: device.battery_charging ?? undefined,
                        }}
                        onLocate={() => handleLocate(device)}
                        onDelete={handleDeleteDevice}
                        onGeofenceSettings={handleGeofenceSettings}
                        onShare={() => {
                          setShareDevice(device);
                          setIsShareQROpen(true);
                        }}
                        onToggleActive={handleToggleActive}
                        onViewHistory={() => handleViewHistory(device)}
                        onViewDetails={(dev) => {
                          setDetailsDevice(dev);
                          setIsDeviceDetailsOpen(true);
                        }}
                        onRelationshipChange={(deviceId, newRelationship) => {
                          setDevices(prev => prev.map(d => 
                            d.id === deviceId ? { ...d, relationship: newRelationship } : d
                          ));
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <TopUpModal
        isOpen={isTopUpOpen}
        onClose={() => setIsTopUpOpen(false)}
        currentBalance={Number(profile.balance)}
        maxBalance={200}
        userId={user.id}
      />

      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        userId={user.id}
        currentDeviceCount={devices.length}
        maxDevices={16}
        onDeviceAdded={refreshDevices}
      />

      {geofenceDevice && (
        <GeofenceSettingsModal
          isOpen={isGeofenceOpen}
          onClose={() => {
            setIsGeofenceOpen(false);
            setGeofenceDevice(null);
          }}
          device={geofenceDevice}
          onUpdate={refreshDevices}
        />
      )}

      <ShareQRModal
        isOpen={isShareQROpen}
        onClose={() => {
          setIsShareQROpen(false);
          setShareDevice(null);
        }}
        deviceToken={shareDevice?.device_token || undefined}
        deviceName={shareDevice?.device_name}
      />

      <LocationHistoryModal
        open={isHistoryOpen}
        onOpenChange={(open) => {
          setIsHistoryOpen(open);
          if (!open) {
            setHistoryDevice(null);
            setDeviceHistory([]);
          }
        }}
        device={historyDevice ? {
          id: historyDevice.id,
          name: historyDevice.device_name,
          phoneNumber: historyDevice.phone_number,
          relationship: historyDevice.relationship || 'family',
          deviceToken: historyDevice.device_token || undefined,
          lastLocation: {
            lat: historyDevice.last_latitude || 0,
            lng: historyDevice.last_longitude || 0,
            address: historyDevice.last_location_name || 'Unknown',
            timestamp: historyDevice.last_updated ? new Date(historyDevice.last_updated) : new Date(),
          },
          isOnline: historyDevice.is_active,
          geofence: {
            enabled: !!(historyDevice.geofence_center_lat && historyDevice.geofence_center_lng),
            centerLat: historyDevice.geofence_center_lat || 0,
            centerLng: historyDevice.geofence_center_lng || 0,
            radiusKm: historyDevice.geofence_radius_km || 1,
          },
        } : null}
        history={deviceHistory}
        isLoading={isLoadingHistory}
        onConfirm={fetchDeviceHistory}
        userBalance={Number(profile.balance)}
      />

      {/* Device Details Modal */}
      <DeviceDetailsModal
        device={detailsDevice}
        isOpen={isDeviceDetailsOpen}
        onClose={() => {
          setIsDeviceDetailsOpen(false);
          setDetailsDevice(null);
        }}
      />

    </div>
  );
};

export default Dashboard;
