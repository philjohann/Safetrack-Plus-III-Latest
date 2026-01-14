import { useState, useEffect } from 'react';

export interface BatteryStatus {
  level: number; // 0-100 percentage
  charging: boolean;
  chargingTime: number | null; // seconds until fully charged
  dischargingTime: number | null; // seconds until empty
  supported: boolean;
}

interface BatteryManager extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  onchargingchange: ((this: BatteryManager, ev: Event) => void) | null;
  onchargingtimechange: ((this: BatteryManager, ev: Event) => void) | null;
  ondischargingtimechange: ((this: BatteryManager, ev: Event) => void) | null;
  onlevelchange: ((this: BatteryManager, ev: Event) => void) | null;
}

declare global {
  interface Navigator {
    getBattery?: () => Promise<BatteryManager>;
  }
}

export function useBatteryStatus(): BatteryStatus {
  const [batteryStatus, setBatteryStatus] = useState<BatteryStatus>({
    level: 100,
    charging: false,
    chargingTime: null,
    dischargingTime: null,
    supported: false
  });

  useEffect(() => {
    let battery: BatteryManager | null = null;

    const updateBatteryInfo = (b: BatteryManager) => {
      setBatteryStatus({
        level: Math.round(b.level * 100),
        charging: b.charging,
        chargingTime: b.chargingTime === Infinity ? null : b.chargingTime,
        dischargingTime: b.dischargingTime === Infinity ? null : b.dischargingTime,
        supported: true
      });
    };

    const initBattery = async () => {
      try {
        // Check for web Battery API (supported in Chrome/Edge on Android and desktop)
        if (navigator.getBattery) {
          battery = await navigator.getBattery();
          updateBatteryInfo(battery);

          // Add event listeners
          battery.addEventListener('chargingchange', () => updateBatteryInfo(battery!));
          battery.addEventListener('levelchange', () => updateBatteryInfo(battery!));
          battery.addEventListener('chargingtimechange', () => updateBatteryInfo(battery!));
          battery.addEventListener('dischargingtimechange', () => updateBatteryInfo(battery!));
        } else {
          console.log('Battery API not supported on this device');
        }
      } catch (error) {
        console.log('Battery status not available:', error);
      }
    };

    initBattery();

    return () => {
      if (battery) {
        battery.removeEventListener('chargingchange', () => {});
        battery.removeEventListener('levelchange', () => {});
        battery.removeEventListener('chargingtimechange', () => {});
        battery.removeEventListener('dischargingtimechange', () => {});
      }
    };
  }, []);

  return batteryStatus;
}

// Utility to get battery icon based on level
export function getBatteryIcon(level: number, charging: boolean): string {
  if (charging) return '🔌';
  if (level >= 80) return '🔋';
  if (level >= 50) return '🔋';
  if (level >= 20) return '🪫';
  return '🪫';
}

// Utility to get battery color class
export function getBatteryColorClass(level: number, charging: boolean): string {
  if (charging) return 'text-primary';
  if (level >= 50) return 'text-success';
  if (level >= 20) return 'text-warning';
  return 'text-destructive';
}
