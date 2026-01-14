import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, MapPin, Bell, Volume2, Clock, Play, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotificationTones } from '@/hooks/useNotificationTones';

const NOTIFICATION_TONES = [
  { id: 'default', name: 'Default Alert', description: 'Standard notification sound' },
  { id: 'urgent', name: 'Urgent Alarm', description: 'High-priority alert tone' },
  { id: 'gentle', name: 'Gentle Chime', description: 'Soft, non-intrusive sound' },
  { id: 'siren', name: 'Emergency Siren', description: 'Loud emergency-style alert' },
  { id: 'bell', name: 'Classic Bell', description: 'Traditional bell sound' },
  { id: 'digital', name: 'Digital Beep', description: 'Modern electronic beep' },
  { id: 'melody', name: 'Alert Melody', description: 'Musical notification tune' },
] as const;

type ToneId = typeof NOTIFICATION_TONES[number]['id'];

interface NotificationSettings {
  tone: ToneId;
  volume: number;
  duration: number;
}

// LocalStorage key prefix for notification settings
const NOTIFICATION_SETTINGS_KEY = 'safetrack-notification-settings';

function getLocalStorageKey(deviceId: string) {
  return `${NOTIFICATION_SETTINGS_KEY}-${deviceId}`;
}

function loadNotificationSettings(deviceId: string): NotificationSettings | null {
  try {
    const stored = localStorage.getItem(getLocalStorageKey(deviceId));
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load notification settings from localStorage:', e);
  }
  return null;
}

function saveNotificationSettings(deviceId: string, settings: NotificationSettings) {
  try {
    localStorage.setItem(getLocalStorageKey(deviceId), JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save notification settings to localStorage:', e);
  }
}

interface GeofenceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  device: {
    id: string;
    device_name: string;
    geofence_center_lat: number | null;
    geofence_center_lng: number | null;
    geofence_radius_km: number | null;
    last_latitude: number | null;
    last_longitude: number | null;
    notification_tone?: string | null;
    notification_volume?: number | null;
    notification_duration?: number | null;
  };
  onUpdate: () => void;
}

export function GeofenceSettingsModal({ isOpen, onClose, device, onUpdate }: GeofenceSettingsModalProps) {
  const [enabled, setEnabled] = useState(!!(device.geofence_center_lat && device.geofence_center_lng));
  const [centerLat, setCenterLat] = useState(device.geofence_center_lat?.toString() || device.last_latitude?.toString() || '11.5');
  const [centerLng, setCenterLng] = useState(device.geofence_center_lng?.toString() || device.last_longitude?.toString() || '122.5');
  const [radiusKm, setRadiusKm] = useState(device.geofence_radius_km || 1);
  const [isSaving, setIsSaving] = useState(false);
  
  // Load from localStorage first, then fall back to database values
  const localSettings = loadNotificationSettings(device.id);
  
  const [notificationTone, setNotificationTone] = useState<ToneId>(
    localSettings?.tone || (device.notification_tone as ToneId) || 'default'
  );
  const [notificationVolume, setNotificationVolume] = useState(
    localSettings?.volume ?? device.notification_volume ?? 80
  );
  const [notificationDuration, setNotificationDuration] = useState(
    localSettings?.duration ?? device.notification_duration ?? 5
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const { playTone, stopTone } = useNotificationTones();

  // Save to localStorage whenever settings change
  useEffect(() => {
    saveNotificationSettings(device.id, {
      tone: notificationTone,
      volume: notificationVolume,
      duration: notificationDuration,
    });
  }, [device.id, notificationTone, notificationVolume, notificationDuration]);

  const handlePreviewTone = async () => {
    if (isPlaying || isTesting) return;
    setIsPlaying(true);
    await playTone(notificationTone, { volume: notificationVolume, duration: 2 });
    setTimeout(() => setIsPlaying(false), 2000);
  };

  const handleTestNotification = async () => {
    if (isTesting || isPlaying) return;
    setIsTesting(true);

    // Show browser notification if permission granted
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('⚠️ Geofence Alert Test', {
        body: `${device.device_name} has left the designated safe zone! (This is a test)`,
        icon: '/pwa-192x192.png',
        tag: 'geofence-test',
        requireInteraction: true,
      });
    }

    // Show toast notification
    toast({
      title: '⚠️ Test Alert',
      description: `${device.device_name} has left the safe zone! (Test notification)`,
      variant: 'destructive',
    });

    // Play the full duration tone
    const testDuration = Math.min(notificationDuration, 10); // Cap at 10s for testing
    await playTone(notificationTone, { volume: notificationVolume, duration: testDuration });
    
    setTimeout(() => {
      setIsTesting(false);
    }, testDuration * 1000);
  };

  const handleStopTest = () => {
    stopTone();
    setIsTesting(false);
    setIsPlaying(false);
  };

  const handleUseCurrentLocation = () => {
    if (device.last_latitude && device.last_longitude) {
      setCenterLat(device.last_latitude.toString());
      setCenterLng(device.last_longitude.toString());
      toast({
        title: "Location Set",
        description: "Using device's last known location as geofence center.",
      });
    } else {
      toast({
        title: "No Location Available",
        description: "Device doesn't have a last known location yet.",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);

    const updateData = enabled
      ? {
          geofence_center_lat: parseFloat(centerLat),
          geofence_center_lng: parseFloat(centerLng),
          geofence_radius_km: radiusKm,
          notification_tone: notificationTone,
          notification_volume: notificationVolume,
          notification_duration: notificationDuration,
        }
      : {
          geofence_center_lat: null,
          geofence_center_lng: null,
          geofence_radius_km: 1,
          notification_tone: notificationTone,
          notification_volume: notificationVolume,
          notification_duration: notificationDuration,
        };

    const { error } = await supabase
      .from('tracked_devices')
      .update(updateData)
      .eq('id', device.id);

    setIsSaving(false);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update geofence settings.",
        variant: "destructive",
      });
      return;
    }

    // Save to localStorage as backup
    saveNotificationSettings(device.id, {
      tone: notificationTone,
      volume: notificationVolume,
      duration: notificationDuration,
    });

    toast({
      title: "Settings Updated",
      description: enabled 
        ? `Geofence set with ${radiusKm}km radius for ${device.device_name}.`
        : `Settings saved for ${device.device_name}.`,
    });

    onUpdate();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Geofence & Notification Settings
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6 py-4">
            {/* Geofence Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium">Enable Geofencing</Label>
                <p className="text-sm text-muted-foreground">
                  Get alerts when {device.device_name} leaves the safe zone
                </p>
              </div>
              <Switch checked={enabled} onCheckedChange={setEnabled} />
            </div>

            {enabled && (
              <>
                {/* Center Location */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Center Location</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleUseCurrentLocation}
                    >
                      <MapPin className="h-4 w-4 mr-1" />
                      Use Current
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lat">Latitude</Label>
                      <Input
                        id="lat"
                        type="number"
                        step="0.0001"
                        value={centerLat}
                        onChange={(e) => setCenterLat(e.target.value)}
                        placeholder="e.g. 11.5"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lng">Longitude</Label>
                      <Input
                        id="lng"
                        type="number"
                        step="0.0001"
                        value={centerLng}
                        onChange={(e) => setCenterLng(e.target.value)}
                        placeholder="e.g. 122.5"
                      />
                    </div>
                  </div>
                </div>

                {/* Radius */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Safe Zone Radius</Label>
                    <span className="text-sm font-semibold text-primary">
                      {radiusKm >= 1 ? `${radiusKm} km` : `${Math.round(radiusKm * 1000)} m`}
                    </span>
                  </div>
                  <Slider
                    value={[radiusKm]}
                    onValueChange={(value) => setRadiusKm(value[0])}
                    min={0.1}
                    max={10}
                    step={0.1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>100 m</span>
                    <span>1 km</span>
                    <span>5 km</span>
                    <span>10 km</span>
                  </div>
                </div>
              </>
            )}

            <Separator />

            {/* Notification Settings Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <Label className="font-medium text-base">Notification Settings</Label>
              </div>

              {/* Notification Tone */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tone">Alert Tone</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePreviewTone}
                    disabled={isPlaying || isTesting}
                    className="gap-1"
                  >
                    <Play className={`h-3 w-3 ${isPlaying ? 'animate-pulse' : ''}`} />
                    {isPlaying ? 'Playing...' : 'Preview'}
                  </Button>
                </div>
                <Select value={notificationTone} onValueChange={(value) => setNotificationTone(value as ToneId)}>
                  <SelectTrigger id="tone" className="w-full">
                    <SelectValue placeholder="Select a tone" />
                  </SelectTrigger>
                  <SelectContent className="bg-background border z-50">
                    {NOTIFICATION_TONES.map((tone) => (
                      <SelectItem key={tone.id} value={tone.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{tone.name}</span>
                          <span className="text-xs text-muted-foreground">{tone.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Volume */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-muted-foreground" />
                    <Label>Volume</Label>
                  </div>
                  <span className="text-sm font-semibold text-primary">{notificationVolume}%</span>
                </div>
                <Slider
                  value={[notificationVolume]}
                  onValueChange={(value) => setNotificationVolume(value[0])}
                  min={10}
                  max={100}
                  step={10}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Quiet</span>
                  <span>Medium</span>
                  <span>Loud</span>
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <Label>Duration</Label>
                  </div>
                  <span className="text-sm font-semibold text-primary">{notificationDuration} sec</span>
                </div>
                <Slider
                  value={[notificationDuration]}
                  onValueChange={(value) => setNotificationDuration(value[0])}
                  min={3}
                  max={30}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>3s</span>
                  <span>15s</span>
                  <span>30s</span>
                </div>
              </div>

              {/* Test Notification Button */}
              <div className="pt-2">
                <Button
                  type="button"
                  variant={isTesting ? "destructive" : "secondary"}
                  className="w-full gap-2"
                  onClick={isTesting ? handleStopTest : handleTestNotification}
                  disabled={isPlaying}
                >
                  <AlertTriangle className={`h-4 w-4 ${isTesting ? 'animate-pulse' : ''}`} />
                  {isTesting ? 'Stop Test' : 'Test Full Alert'}
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Simulates a geofence breach with current settings
                </p>
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
