import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Smartphone,
  Monitor,
  Tablet,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryMedium,
  BatteryLow,
  BatteryWarning,
  Zap,
  MapPin,
  Clock,
  Wifi,
  WifiOff,
  Shield,
  ShieldCheck,
  ShieldX,
  Calendar,
  Activity,
  Globe,
  Cpu,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { TrackedDevice } from '@/types';
import { formatDistanceToNow, format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { BatteryOptimizationGuide } from '@/components/BatteryOptimizationGuide';

interface DeviceDetailsModalProps {
  device: TrackedDevice | null;
  isOpen: boolean;
  onClose: () => void;
}

interface LocationHistoryEntry {
  id: string;
  latitude: number;
  longitude: number;
  location_name: string | null;
  recorded_at: string;
}

export function DeviceDetailsModal({ device, isOpen, onClose }: DeviceDetailsModalProps) {
  const [locationHistory, setLocationHistory] = useState<LocationHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [showBatteryGuide, setShowBatteryGuide] = useState(false);
  useEffect(() => {
    if (device && isOpen) {
      fetchLocationHistory();
    }
  }, [device, isOpen]);

  const fetchLocationHistory = async () => {
    if (!device) return;
    
    setIsLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('location_history')
        .select('*')
        .eq('device_id', device.id)
        .order('recorded_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setLocationHistory(data || []);
    } catch (error) {
      console.error('Error fetching location history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  if (!device) return null;

  const getDeviceTypeIcon = () => {
    switch (device.deviceType) {
      case 'mobile': return <Smartphone className="h-8 w-8" />;
      case 'tablet': return <Tablet className="h-8 w-8" />;
      case 'desktop': return <Monitor className="h-8 w-8" />;
      default: return <Smartphone className="h-8 w-8" />;
    }
  };

  const getBatteryIcon = () => {
    if (device.batteryCharging) return <BatteryCharging className="h-5 w-5" />;
    if (device.batteryLevel === undefined) return <Battery className="h-5 w-5" />;
    if (device.batteryLevel >= 80) return <BatteryFull className="h-5 w-5" />;
    if (device.batteryLevel >= 40) return <BatteryMedium className="h-5 w-5" />;
    if (device.batteryLevel >= 20) return <BatteryLow className="h-5 w-5" />;
    return <BatteryWarning className="h-5 w-5" />;
  };

  const getBatteryColorClass = () => {
    if (device.batteryCharging) return 'text-primary';
    if (device.batteryLevel === undefined) return 'text-muted-foreground';
    if (device.batteryLevel >= 50) return 'text-success';
    if (device.batteryLevel >= 20) return 'text-warning';
    return 'text-destructive';
  };

  const getBatteryProgressColor = () => {
    if (device.batteryCharging) return 'bg-primary';
    if (device.batteryLevel === undefined) return 'bg-muted';
    if (device.batteryLevel >= 50) return 'bg-success';
    if (device.batteryLevel >= 20) return 'bg-warning';
    return 'bg-destructive';
  };

  const getConnectionStatus = () => {
    if (!device.lastLocation.timestamp) return { status: 'unknown', label: 'Unknown' };
    
    const lastUpdate = new Date(device.lastLocation.timestamp);
    const minutesAgo = (Date.now() - lastUpdate.getTime()) / (1000 * 60);
    
    if (minutesAgo < 5) return { status: 'excellent', label: 'Excellent', color: 'text-success' };
    if (minutesAgo < 15) return { status: 'good', label: 'Good', color: 'text-success' };
    if (minutesAgo < 60) return { status: 'fair', label: 'Fair', color: 'text-warning' };
    if (minutesAgo < 1440) return { status: 'poor', label: 'Poor', color: 'text-destructive' };
    return { status: 'offline', label: 'Offline', color: 'text-muted-foreground' };
  };

  const connection = getConnectionStatus();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground font-bold">
              {device.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{device.name}</h2>
              <p className="text-sm text-muted-foreground font-normal">{device.phoneNumber}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-120px)] pr-4">
          <div className="space-y-6 pb-4">
            {/* Connection Status */}
            <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Connection Status
                </h3>
                <Badge variant={device.isOnline ? 'success' : 'muted'}>
                  {device.isOnline ? 'Online' : 'Offline'}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Signal Quality</p>
                  <div className="flex items-center gap-2">
                    {device.isOnline ? (
                      <Wifi className={`h-4 w-4 ${connection.color}`} />
                    ) : (
                      <WifiOff className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className={`text-sm font-medium ${connection.color}`}>
                      {connection.label}
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Last Update</p>
                  <p className="text-sm font-medium">
                    {formatDistanceToNow(device.lastLocation.timestamp, { addSuffix: true })}
                  </p>
                </div>
              </div>

              {/* Geofence Status */}
              <div className="mt-3 pt-3 border-t border-border/50">
                <div className="flex items-center gap-2">
                  {device.geofence.enabled ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      <span className="text-sm">Geofence Active ({device.geofence.radiusKm}km radius)</span>
                    </>
                  ) : (
                    <>
                      <ShieldX className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">No Geofence Set</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Battery Status */}
            {device.batteryLevel !== undefined && (
              <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
                <h3 className="font-medium flex items-center gap-2 mb-3">
                  {getBatteryIcon()}
                  Battery Status
                </h3>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`flex items-center gap-2 ${getBatteryColorClass()}`}>
                      <span className="text-2xl font-bold">{device.batteryLevel}%</span>
                      {device.batteryCharging && (
                        <div className="flex items-center gap-1 text-sm">
                          <Zap className="h-4 w-4" />
                          Charging
                        </div>
                      )}
                    </div>
                    {device.batteryLevel <= 20 && !device.batteryCharging && (
                      <Badge variant="destructive" className="animate-pulse">
                        Low Battery
                      </Badge>
                    )}
                  </div>
                  
                  <div className="relative h-3 rounded-full bg-muted overflow-hidden">
                    <div 
                      className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${getBatteryProgressColor()}`}
                      style={{ width: `${device.batteryLevel}%` }}
                    />
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {device.batteryLevel >= 80 
                      ? 'Battery is in good condition'
                      : device.batteryLevel >= 50
                      ? 'Moderate battery level'
                      : device.batteryLevel >= 20
                      ? 'Consider charging soon'
                      : 'Critical battery level - charge immediately'
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Device Information */}
            <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
              <h3 className="font-medium flex items-center gap-2 mb-3">
                <Cpu className="h-4 w-4 text-primary" />
                Device Information
              </h3>
              
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 rounded-lg bg-background border">
                  {getDeviceTypeIcon()}
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-medium">
                    {device.deviceBrand || 'Unknown'} {device.deviceModel && device.deviceModel !== 'Unknown' ? device.deviceModel : ''}
                  </p>
                  <p className="text-sm text-muted-foreground capitalize">
                    {device.deviceType || 'Mobile'} Device
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Operating System</p>
                  <p className="font-medium">{device.deviceOs || 'Unknown'} {device.deviceOsVersion || ''}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Browser</p>
                  <p className="font-medium truncate">{device.deviceBrowser || 'Unknown'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Device Type</p>
                  <p className="font-medium capitalize">{device.deviceType || 'Mobile'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Relationship</p>
                  <p className="font-medium capitalize">{device.relationship}</p>
                </div>
              </div>
            </div>

            {/* Current Location */}
            <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
              <h3 className="font-medium flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-primary" />
                Current Location
              </h3>
              
              <div className="space-y-2">
                <p className="text-sm">{device.lastLocation.address}</p>
                <p className="text-xs text-muted-foreground">
                  Coordinates: {device.lastLocation.lat.toFixed(6)}, {device.lastLocation.lng.toFixed(6)}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Last updated {formatDistanceToNow(device.lastLocation.timestamp, { addSuffix: true })}
                </p>
              </div>
            </div>

            {/* Location History */}
            <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Recent Activity
                </h3>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={fetchLocationHistory}
                  disabled={isLoadingHistory}
                >
                  <RefreshCw className={`h-3 w-3 ${isLoadingHistory ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              
              {isLoadingHistory ? (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Loading history...
                </div>
              ) : locationHistory.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  No location history available
                </div>
              ) : (
                <div className="space-y-2">
                  {locationHistory.slice(0, 5).map((entry, index) => (
                    <div 
                      key={entry.id} 
                      className={`flex items-start gap-3 text-sm ${index !== 0 ? 'opacity-70' : ''}`}
                    >
                      <div className="flex flex-col items-center">
                        <div className={`w-2 h-2 rounded-full ${index === 0 ? 'bg-primary' : 'bg-muted-foreground'}`} />
                        {index < locationHistory.slice(0, 5).length - 1 && (
                          <div className="w-0.5 h-8 bg-border" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pb-2">
                        <p className="truncate font-medium">
                          {entry.location_name || 'Unknown location'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(entry.recorded_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Battery Optimization Guide */}
            {device.deviceOs?.toLowerCase() === 'android' && (
              <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium flex items-center gap-2">
                    <Settings className="h-4 w-4 text-primary" />
                    Battery Optimization
                  </h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowBatteryGuide(true)}
                  >
                    View Guide
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Share battery optimization instructions with {device.name} to ensure reliable background tracking.
                </p>
              </div>
            )}

            <BatteryOptimizationGuide 
              isOpen={showBatteryGuide} 
              onClose={() => setShowBatteryGuide(false)}
              deviceBrand={device.deviceBrand || undefined}
            />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
