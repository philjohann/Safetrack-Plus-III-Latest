import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Smartphone, 
  Download, 
  Check, 
  MapPin, 
  Bell, 
  Battery, 
  BatteryCharging,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Share,
  Plus,
  MoreVertical,
  Navigation,
  Trash2,
  AlertTriangle,
  Loader2,
  Wifi,
  Radio,
  Monitor,
  Tablet,
  Zap,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useDeviceInfo, getDeviceSummary } from '@/hooks/useDeviceInfo';
import { useBatteryStatus, getBatteryColorClass } from '@/hooks/useBatteryStatus';
import { BatteryOptimizationGuide } from '@/components/BatteryOptimizationGuide';

interface DeviceRegistration {
  deviceToken: string;
  deviceName: string;
  registeredAt: string;
  locationEnabled: boolean;
}

const LOCATION_UPDATE_INTERVAL = 60000; // 1 minute
const MIN_DISTANCE_METERS = 10; // Minimum distance change to send update

const InstallTracker = () => {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token');
  const deviceInfo = useDeviceInfo();
  const batteryStatus = useBatteryStatus();
  
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  
  // Registration state
  const [registration, setRegistration] = useState<DeviceRegistration | null>(null);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [showUnregisterDialog, setShowUnregisterDialog] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [isSendingLocation, setIsSendingLocation] = useState(false);
  const [lastSentTime, setLastSentTime] = useState<Date | null>(null);
  const [lastAddress, setLastAddress] = useState<string | null>(null);
  const [isBackgroundTracking, setIsBackgroundTracking] = useState(false);
  const [locationCount, setLocationCount] = useState(0);
  const [showBatteryGuide, setShowBatteryGuide] = useState(false);

  // Refs for background tracking
  const watchIdRef = useRef<number | null>(null);
  const lastPositionRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastSendTimeRef = useRef<number>(0);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Load registration from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('safetrack_registration');
    if (stored) {
      setRegistration(JSON.parse(stored));
    }

    const storedTracking = localStorage.getItem('safetrack_background_tracking');
    if (storedTracking === 'true') {
      setIsBackgroundTracking(true);
    }

    // Detect platform
    const userAgent = navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setIsAndroid(/android/.test(userAgent));

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Check location permission
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setLocationPermission(result.state as 'granted' | 'denied' | 'prompt');
        result.onchange = () => {
          setLocationPermission(result.state as 'granted' | 'denied' | 'prompt');
        };
      });
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Auto-open registration dialog if token is in URL
  useEffect(() => {
    if (tokenFromUrl && !registration) {
      setManualToken(tokenFromUrl);
      setShowRegisterDialog(true);
    }
  }, [tokenFromUrl, registration]);

  // Calculate distance between two points in meters
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Send location to server
  const sendLocationToServer = useCallback(async (latitude: number, longitude: number) => {
    if (!registration) return;

    // Check if enough time has passed since last send
    const now = Date.now();
    if (now - lastSendTimeRef.current < LOCATION_UPDATE_INTERVAL) {
      // Check if position has changed significantly
      if (lastPositionRef.current) {
        const distance = calculateDistance(
          lastPositionRef.current.lat, 
          lastPositionRef.current.lng,
          latitude,
          longitude
        );
        if (distance < MIN_DISTANCE_METERS) {
          return; // Position hasn't changed enough
        }
      }
    }

    setIsSendingLocation(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('update-tracker-location', {
        body: {
          device_token: registration.deviceToken,
          latitude,
          longitude,
          location_name: null, // Server will geocode
          battery_level: batteryStatus.supported ? batteryStatus.level : null,
          battery_charging: batteryStatus.supported ? batteryStatus.charging : null
        }
      });

      if (error) {
        console.error('Error sending location:', error);
      } else {
        lastSendTimeRef.current = now;
        lastPositionRef.current = { lat: latitude, lng: longitude };
        setLastSentTime(new Date());
        setLocationCount(prev => prev + 1);
        if (data?.address) {
          setLastAddress(data.address);
        }
        console.log('Location sent successfully:', data);
      }
    } catch (error) {
      console.error('Failed to send location:', error);
    } finally {
      setIsSendingLocation(false);
    }
  }, [registration]);

  // Start background location tracking with watchPosition
  const startBackgroundTracking = useCallback(() => {
    if (!registration || locationPermission !== 'granted') return;
    if (watchIdRef.current !== null) return; // Already watching

    console.log('Starting background location tracking...');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        console.log('Got position update:', position.coords.latitude, position.coords.longitude);
        sendLocationToServer(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.error('Location watch error:', error);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationPermission('denied');
          stopBackgroundTracking();
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 60000 // Cache position for 1 minute
      }
    );

    setIsBackgroundTracking(true);
    localStorage.setItem('safetrack_background_tracking', 'true');
    toast.success('Background tracking enabled');
  }, [registration, locationPermission, sendLocationToServer]);

  // Stop background tracking
  const stopBackgroundTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsBackgroundTracking(false);
    localStorage.setItem('safetrack_background_tracking', 'false');
  }, []);

  // Auto-start tracking if previously enabled
  useEffect(() => {
    if (registration && locationPermission === 'granted' && isBackgroundTracking) {
      startBackgroundTracking();
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [registration, locationPermission]);

  // Periodic fallback for when watchPosition isn't triggered
  useEffect(() => {
    if (!registration || locationPermission !== 'granted' || !isBackgroundTracking) return;

    const interval = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          sendLocationToServer(position.coords.latitude, position.coords.longitude);
        },
        (error) => console.error('Fallback location error:', error),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    }, LOCATION_UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [registration, locationPermission, isBackgroundTracking, sendLocationToServer]);

  // Keep-alive for background using Page Visibility API
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && registration && isBackgroundTracking) {
        // App is going to background, send current location
        navigator.geolocation.getCurrentPosition(
          (position) => {
            sendLocationToServer(position.coords.latitude, position.coords.longitude);
          },
          (error) => console.error('Background send error:', error),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [registration, isBackgroundTracking, sendLocationToServer]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  };

  const handleRegister = async () => {
    const token = manualToken.trim();
    if (!token) {
      toast.error('Please enter a device token');
      return;
    }

    setIsRegistering(true);

    try {
      // Use edge function to validate token and save device info (bypasses RLS)
      const { data, error } = await supabase.functions.invoke('validate-device-token', {
        body: { 
          device_token: token,
          device_info: {
            brand: deviceInfo.brand,
            model: deviceInfo.model,
            os: deviceInfo.os,
            osVersion: deviceInfo.osVersion,
            browser: `${deviceInfo.browserName} ${deviceInfo.browserVersion}`,
            deviceType: deviceInfo.deviceType,
            batteryLevel: batteryStatus.supported ? batteryStatus.level : null,
            batteryCharging: batteryStatus.supported ? batteryStatus.charging : null
          }
        }
      });

      if (error) {
        console.error('Validation error:', error);
        toast.error('Registration failed. Please try again.');
        setIsRegistering(false);
        return;
      }

      if (!data?.valid) {
        toast.error('Invalid token. Please check and try again.');
        setIsRegistering(false);
        return;
      }

      const newRegistration: DeviceRegistration = {
        deviceToken: token,
        deviceName: data.device_name,
        registeredAt: new Date().toISOString(),
        locationEnabled: locationPermission === 'granted'
      };

      localStorage.setItem('safetrack_registration', JSON.stringify(newRegistration));
      setRegistration(newRegistration);
      setShowRegisterDialog(false);
      setManualToken('');
      toast.success(`Registered as ${data.device_name}!`);
    } catch (err) {
      console.error('Registration error:', err);
      toast.error('Registration failed. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUnregister = () => {
    stopBackgroundTracking();
    localStorage.removeItem('safetrack_registration');
    setRegistration(null);
    setShowUnregisterDialog(false);
    setLastSentTime(null);
    setLastAddress(null);
    setLocationCount(0);
    toast.success('Device unregistered successfully');
  };

  const requestLocationPermission = async () => {
    try {
      await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000
        });
      });
      
      setLocationPermission('granted');
      
      if (registration) {
        const updated = { ...registration, locationEnabled: true };
        localStorage.setItem('safetrack_registration', JSON.stringify(updated));
        setRegistration(updated);
      }
      
      toast.success('Location access enabled!');
    } catch (error) {
      setLocationPermission('denied');
      toast.error('Location permission denied. Please enable it in your device settings.');
    }
  };

  const sendLocationNow = async () => {
    if (!registration) return;
    
    setIsSendingLocation(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000
        });
      });
      await sendLocationToServer(position.coords.latitude, position.coords.longitude);
    } catch (error) {
      toast.error('Failed to get location');
    } finally {
      setIsSendingLocation(false);
    }
  };

  const features = [
    {
      icon: MapPin,
      title: 'Location Sharing',
      description: 'Share your location securely with family members when they request it.'
    },
    {
      icon: Bell,
      title: 'Geofence Alerts',
      description: 'Get notified when you leave designated safe zones.'
    },
    {
      icon: Battery,
      title: 'Battery Efficient',
      description: 'Optimized to minimize battery drain while staying connected.'
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4 lg:px-8">
          {/* Hero */}
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Smartphone className="h-4 w-4" />
              Tracker App Installation
            </div>
            
            <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4">
              Install <span className="text-primary">SafeTrack</span> on This Device
            </h1>
            
            <p className="text-muted-foreground text-lg">
              This app allows your family to check your location for safety purposes. 
              Install it to stay connected with your loved ones.
            </p>
          </div>

          {/* Main Card */}
          <div className="max-w-md mx-auto mb-12">
            <Card className="overflow-hidden">
              {/* Sticky Header on Mobile */}
              <div className="bg-gradient-primary p-6 text-center sticky top-0 z-10 md:static">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-4 md:w-20 md:h-20 w-14 h-14">
                  <MapPin className="h-10 w-10 text-primary-foreground md:h-10 md:w-10 h-7 w-7" />
                </div>
                <h2 className="text-xl font-display font-bold text-primary-foreground">SafeTrack Locator</h2>
                <p className="text-primary-foreground/80 text-sm">Family Location Sharing</p>
              </div>
              
              <CardContent className="p-6">
                {/* Registered Device View */}
                {registration ? (
                  <div className="space-y-6">
                    {/* Registration Status */}
                    <div className="text-center py-2">
                      <div className="w-12 h-12 mx-auto rounded-full bg-success/20 flex items-center justify-center mb-3">
                        <Check className="h-6 w-6 text-success" />
                      </div>
                      <h3 className="font-semibold text-lg">Device Registered</h3>
                      <p className="text-muted-foreground text-sm mt-1">
                        {registration.deviceName}
                      </p>
                    </div>

                    {/* Device Info */}
                    <div className="space-y-3 p-4 rounded-lg bg-muted/50">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Device Name</span>
                        <span className="font-medium">{registration.deviceName}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Device</span>
                        <span className="font-medium flex items-center gap-1.5">
                          {deviceInfo.deviceType === 'mobile' && <Smartphone className="h-3 w-3" />}
                          {deviceInfo.deviceType === 'tablet' && <Tablet className="h-3 w-3" />}
                          {deviceInfo.deviceType === 'desktop' && <Monitor className="h-3 w-3" />}
                          {getDeviceSummary(deviceInfo)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Brand/Model</span>
                        <span className="font-medium">{deviceInfo.brand} {deviceInfo.model !== 'Unknown' ? deviceInfo.model : ''}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">OS</span>
                        <span className="font-medium">{deviceInfo.os} {deviceInfo.osVersion}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Browser</span>
                        <span className="font-medium">{deviceInfo.browserName} {deviceInfo.browserVersion}</span>
                      </div>
                      {deviceInfo.isNative && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Mode</span>
                          <span className="font-medium text-primary">Native App</span>
                        </div>
                      )}
                      {batteryStatus.supported && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Battery</span>
                          <span className={`font-medium flex items-center gap-1.5 ${getBatteryColorClass(batteryStatus.level, batteryStatus.charging)}`}>
                            {batteryStatus.charging ? (
                              <BatteryCharging className="h-4 w-4" />
                            ) : batteryStatus.level >= 80 ? (
                              <BatteryFull className="h-4 w-4" />
                            ) : batteryStatus.level >= 40 ? (
                              <BatteryMedium className="h-4 w-4" />
                            ) : (
                              <BatteryLow className="h-4 w-4" />
                            )}
                            {batteryStatus.level}%
                            {batteryStatus.charging && <Zap className="h-3 w-3" />}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Registered</span>
                        <span className="font-medium">
                          {new Date(registration.registeredAt).toLocaleDateString()}
                        </span>
                      </div>
                      {lastSentTime && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Last Update</span>
                          <span className="font-medium">
                            {lastSentTime.toLocaleTimeString()}
                          </span>
                        </div>
                      )}
                      {lastAddress && (
                        <div className="text-sm">
                          <span className="text-muted-foreground">Last Location</span>
                          <p className="font-medium text-xs mt-1 line-clamp-2">{lastAddress}</p>
                        </div>
                      )}
                      {locationCount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Updates Sent</span>
                          <span className="font-medium">{locationCount}</span>
                        </div>
                      )}
                    </div>

                    {/* Location Status */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 rounded-lg border">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            locationPermission === 'granted' ? 'bg-success/20' : 'bg-warning/20'
                          }`}>
                            <Navigation className={`h-5 w-5 ${
                              locationPermission === 'granted' ? 'text-success' : 'text-warning'
                            }`} />
                          </div>
                          <div>
                            <p className="font-medium text-sm">Location Access</p>
                            <p className="text-xs text-muted-foreground">
                              {locationPermission === 'granted' ? 'Enabled' : 'Not enabled'}
                            </p>
                          </div>
                        </div>
                        {locationPermission !== 'granted' && (
                          <Button size="sm" onClick={requestLocationPermission}>
                            Enable
                          </Button>
                        )}
                      </div>

                      {/* Background Tracking Toggle */}
                      {locationPermission === 'granted' && (
                        <div className="flex items-center justify-between p-4 rounded-lg border">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isBackgroundTracking ? 'bg-success/20' : 'bg-muted'
                            }`}>
                              <Radio className={`h-5 w-5 ${
                                isBackgroundTracking ? 'text-success' : 'text-muted-foreground'
                              }`} />
                            </div>
                            <div>
                              <p className="font-medium text-sm">Background Tracking</p>
                              <p className="text-xs text-muted-foreground">
                                {isBackgroundTracking ? 'Active - Tracking continuously' : 'Disabled'}
                              </p>
                            </div>
                          </div>
                          <Button 
                            size="sm" 
                            variant={isBackgroundTracking ? "destructive" : "default"}
                            onClick={isBackgroundTracking ? stopBackgroundTracking : startBackgroundTracking}
                          >
                            {isBackgroundTracking ? 'Stop' : 'Start'}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Battery Optimization Guide */}
                    {(deviceInfo.os === 'Android' || deviceInfo.deviceType === 'mobile') && (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setShowBatteryGuide(true)}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Battery Optimization Settings
                      </Button>
                    )}

                    {/* Status Indicator */}
                    {isBackgroundTracking && (
                      <div className="flex items-center justify-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                        <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                        <span className="text-sm text-success font-medium">Tracking Active</span>
                        {isSendingLocation && (
                          <Loader2 className="h-4 w-4 animate-spin text-success" />
                        )}
                      </div>
                    )}

                    {/* Manual Send Button */}
                    {locationPermission === 'granted' && (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={sendLocationNow}
                        disabled={isSendingLocation}
                      >
                        {isSendingLocation ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Sending Location...
                          </>
                        ) : (
                          <>
                            <MapPin className="h-4 w-4 mr-2" />
                            Send Location Now
                          </>
                        )}
                      </Button>
                    )}

                    {/* Unregister Button */}
                    <Button 
                      variant="outline" 
                      className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setShowUnregisterDialog(true)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Unregister Device
                    </Button>
                  </div>
                ) : (
                  /* Not Registered View */
                  <div className="space-y-6">
                    {/* Register Button */}
                    <Button 
                      size="lg" 
                      className="w-full"
                      onClick={() => setShowRegisterDialog(true)}
                    >
                      <Smartphone className="h-5 w-5 mr-2" />
                      Register This Device
                    </Button>

                    {/* Install Instructions */}
                    {!isInstalled && (
                      <div className="border-t pt-6">
                        <p className="text-sm text-muted-foreground text-center mb-4">
                          After registering, install the app:
                        </p>

                        {deferredPrompt && (
                          <Button 
                            variant="outline"
                            size="lg" 
                            className="w-full"
                            onClick={handleInstall}
                          >
                            <Download className="h-5 w-5 mr-2" />
                            Install App
                          </Button>
                        )}

                        {isIOS && !deferredPrompt && (
                          <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0">
                                1
                              </div>
                              <p className="text-sm">
                                Tap <Share className="h-4 w-4 inline" /> Share button
                              </p>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0">
                                2
                              </div>
                              <p className="text-sm">
                                Tap <Plus className="h-4 w-4 inline" /> "Add to Home Screen"
                              </p>
                            </div>
                          </div>
                        )}

                        {isAndroid && !deferredPrompt && (
                          <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0">
                                1
                              </div>
                              <p className="text-sm">
                                Tap <MoreVertical className="h-4 w-4 inline" /> menu button
                              </p>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0">
                                2
                              </div>
                              <p className="text-sm">
                                Tap "Install app" or "Add to Home Screen"
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {isInstalled && (
                      <div className="text-center py-4">
                        <div className="w-12 h-12 mx-auto rounded-full bg-success/20 flex items-center justify-center mb-3">
                          <Check className="h-6 w-6 text-success" />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          App installed! Register to start sharing location.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Features */}
          <div className="max-w-3xl mx-auto">
            <h3 className="text-xl font-display font-bold text-center mb-8">What This App Does</h3>
            
            <div className="grid sm:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <Card key={index} className="text-center p-6">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h4 className="font-semibold mb-2">{feature.title}</h4>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Privacy Note */}
          <div className="max-w-2xl mx-auto mt-12">
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="p-6 text-center">
                <h4 className="font-semibold mb-2">Privacy & Safety</h4>
                <p className="text-sm text-muted-foreground">
                  Your location is only shared when requested by authorized family members. 
                  You maintain control and can see who has access to your location at any time.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />

      {/* Register Device Dialog */}
      <Dialog open={showRegisterDialog} onOpenChange={setShowRegisterDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Register Device</DialogTitle>
            <DialogDescription>
              Enter the registration token provided by your family member.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="token">Registration Token</Label>
              <Input
                id="token"
                placeholder="Paste your registration token here"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                disabled={isRegistering}
              />
              <p className="text-xs text-muted-foreground">
                This token links this device to your family member's account.
              </p>
            </div>

            {/* Location Permission Note */}
            <div className="p-4 rounded-lg bg-muted/50 space-y-3">
              <div className="flex items-center gap-2">
                <Navigation className="h-5 w-5 text-primary" />
                <span className="font-medium text-sm">Location Access Required</span>
              </div>
              <p className="text-xs text-muted-foreground">
                After registration, you'll need to enable location access so your family can check your location.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowRegisterDialog(false)} disabled={isRegistering}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleRegister} disabled={isRegistering}>
              {isRegistering ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Registering...
                </>
              ) : (
                'Register'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unregister Confirmation Dialog */}
      <Dialog open={showUnregisterDialog} onOpenChange={setShowUnregisterDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Unregister Device?
            </DialogTitle>
            <DialogDescription>
              This will remove this device from SafeTrack. Your family will no longer be able to check your location.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setShowUnregisterDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" className="flex-1" onClick={handleUnregister}>
              Unregister
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Battery Optimization Guide Modal */}
      <BatteryOptimizationGuide
        isOpen={showBatteryGuide}
        onClose={() => setShowBatteryGuide(false)}
        deviceBrand={deviceInfo.brand}
      />
    </div>
  );
};

export default InstallTracker;
