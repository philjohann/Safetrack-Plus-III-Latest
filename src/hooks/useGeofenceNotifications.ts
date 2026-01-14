import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Device {
  id: string;
  device_name: string;
  last_latitude: number | null;
  last_longitude: number | null;
  geofence_center_lat: number | null;
  geofence_center_lng: number | null;
  geofence_radius_km: number | null;
}

// Calculate distance between two points using Haversine formula
function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Request notification permission
async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
}

// Send push notification
function sendNotification(title: string, body: string, icon?: string) {
  if (Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: icon || '/pwa-192x192.png',
      tag: 'geofence-alert',
      requireInteraction: true,
    });
  }
}

export function useGeofenceNotifications(userId: string | undefined) {
  const notifiedDevicesRef = useRef<Set<string>>(new Set());
  const hasPermissionRef = useRef(false);

  // Request permission on mount
  useEffect(() => {
    requestNotificationPermission().then((granted) => {
      hasPermissionRef.current = granted;
      if (!granted) {
        console.log('Notification permission not granted');
      }
    });
  }, []);

  // Check if device is outside geofence
  const checkGeofence = useCallback((device: Device): boolean => {
    if (
      !device.last_latitude ||
      !device.last_longitude ||
      !device.geofence_center_lat ||
      !device.geofence_center_lng ||
      !device.geofence_radius_km
    ) {
      return false;
    }

    const distance = calculateDistance(
      device.last_latitude,
      device.last_longitude,
      device.geofence_center_lat,
      device.geofence_center_lng
    );

    return distance > device.geofence_radius_km;
  }, []);

  // Handle geofence breach
  const handleGeofenceBreach = useCallback(
    (device: Device) => {
      const notificationKey = `${device.id}-${Date.now()}`;
      
      // Prevent duplicate notifications within 5 minutes
      const lastNotificationTime = localStorage.getItem(`geofence-${device.id}`);
      if (lastNotificationTime) {
        const timeSinceLastNotification = Date.now() - parseInt(lastNotificationTime);
        if (timeSinceLastNotification < 5 * 60 * 1000) {
          return;
        }
      }

      // Send browser notification
      if (hasPermissionRef.current) {
        sendNotification(
          '⚠️ Geofence Alert',
          `${device.device_name} has left the designated safe zone!`
        );
      }

      // Show toast notification
      toast({
        title: '⚠️ Geofence Alert',
        description: `${device.device_name} has left the designated safe zone!`,
        variant: 'destructive',
      });

      // Store notification time
      localStorage.setItem(`geofence-${device.id}`, Date.now().toString());
      notifiedDevicesRef.current.add(device.id);
    },
    []
  );

  // Handle device returning to geofence
  const handleGeofenceReturn = useCallback((device: Device) => {
    if (notifiedDevicesRef.current.has(device.id)) {
      // Show return notification
      if (hasPermissionRef.current) {
        sendNotification(
          '✅ Device Returned',
          `${device.device_name} is back in the safe zone.`
        );
      }

      toast({
        title: '✅ Device Returned',
        description: `${device.device_name} is back in the safe zone.`,
      });

      notifiedDevicesRef.current.delete(device.id);
      localStorage.removeItem(`geofence-${device.id}`);
    }
  }, []);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('geofence-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tracked_devices',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const device = payload.new as Device;
          
          const isOutsideGeofence = checkGeofence(device);
          
          if (isOutsideGeofence) {
            handleGeofenceBreach(device);
          } else {
            handleGeofenceReturn(device);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, checkGeofence, handleGeofenceBreach, handleGeofenceReturn]);

  // Initial check for all devices
  const checkAllDevices = useCallback(
    async (devices: Device[]) => {
      devices.forEach((device) => {
        const isOutside = checkGeofence(device);
        if (isOutside && !notifiedDevicesRef.current.has(device.id)) {
          // Check if we already notified recently
          const lastNotificationTime = localStorage.getItem(`geofence-${device.id}`);
          if (!lastNotificationTime) {
            handleGeofenceBreach(device);
          }
        }
      });
    },
    [checkGeofence, handleGeofenceBreach]
  );

  return {
    checkAllDevices,
    requestPermission: requestNotificationPermission,
    hasPermission: hasPermissionRef.current,
  };
}
