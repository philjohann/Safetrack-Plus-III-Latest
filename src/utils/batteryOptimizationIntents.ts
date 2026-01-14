/**
 * Battery Optimization Intent Utilities
 * 
 * These intents are used to launch manufacturer-specific battery optimization settings
 * on Android devices. They require a custom Capacitor plugin to work.
 * 
 * To use these in a native Android app:
 * 1. Export project to GitHub
 * 2. Add the BatteryOptimization plugin (see android/app/src/main/java/...)
 * 3. Build and run with Capacitor
 */

export interface BatteryOptimizationIntent {
  brand: string;
  action: string;
  packageName?: string;
  className?: string;
  description: string;
}

export const BATTERY_OPTIMIZATION_INTENTS: BatteryOptimizationIntent[] = [
  // Xiaomi/MIUI
  {
    brand: 'xiaomi',
    action: 'miui.intent.action.OP_AUTO_START',
    description: 'Open MIUI Auto-start settings'
  },
  {
    brand: 'xiaomi',
    action: 'android.settings.APPLICATION_DETAILS_SETTINGS',
    packageName: 'com.miui.securitycenter',
    description: 'Open MIUI Security Center'
  },
  // Samsung
  {
    brand: 'samsung',
    action: 'android.settings.APPLICATION_DETAILS_SETTINGS',
    description: 'Open App Settings'
  },
  {
    brand: 'samsung',
    action: 'com.samsung.android.sm.ACTION_BATTERY_OPTIMIZATION',
    packageName: 'com.samsung.android.lool',
    description: 'Open Samsung Battery Optimization'
  },
  // OPPO/Realme/OnePlus
  {
    brand: 'oppo',
    action: 'android.settings.APPLICATION_DETAILS_SETTINGS',
    description: 'Open App Settings'
  },
  {
    brand: 'oppo',
    packageName: 'com.coloros.safecenter',
    className: 'com.coloros.safecenter.permission.startup.StartupAppListActivity',
    action: 'android.intent.action.MAIN',
    description: 'Open ColorOS Auto-start'
  },
  // Vivo
  {
    brand: 'vivo',
    packageName: 'com.vivo.permissionmanager',
    className: 'com.vivo.permissionmanager.activity.BgStartUpManagerActivity',
    action: 'android.intent.action.MAIN',
    description: 'Open Vivo Background Start Manager'
  },
  // Huawei/Honor
  {
    brand: 'huawei',
    packageName: 'com.huawei.systemmanager',
    className: 'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity',
    action: 'android.intent.action.MAIN',
    description: 'Open Huawei Startup Manager'
  },
  // Generic Android
  {
    brand: 'generic',
    action: 'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS',
    description: 'Open Battery Optimization Settings'
  },
  {
    brand: 'generic',
    action: 'android.settings.APPLICATION_DETAILS_SETTINGS',
    description: 'Open App Settings'
  }
];

export function getIntentsForBrand(brand: string): BatteryOptimizationIntent[] {
  const normalizedBrand = brand.toLowerCase();
  
  // Map related brands
  const brandMap: Record<string, string[]> = {
    'xiaomi': ['xiaomi', 'redmi', 'poco', 'mi'],
    'oppo': ['oppo', 'realme', 'oneplus'],
    'vivo': ['vivo', 'iqoo'],
    'huawei': ['huawei', 'honor'],
    'samsung': ['samsung'],
  };

  for (const [mainBrand, aliases] of Object.entries(brandMap)) {
    if (aliases.some(alias => normalizedBrand.includes(alias))) {
      return BATTERY_OPTIMIZATION_INTENTS.filter(
        intent => intent.brand === mainBrand || intent.brand === 'generic'
      );
    }
  }

  return BATTERY_OPTIMIZATION_INTENTS.filter(intent => intent.brand === 'generic');
}

/**
 * Check if running in Capacitor native environment
 */
export function isNativeApp(): boolean {
  return typeof (window as any).Capacitor !== 'undefined' && 
         (window as any).Capacitor.isNativePlatform?.();
}

/**
 * Get the BatteryOptimization plugin instance
 */
function getBatteryOptimizationPlugin() {
  return (window as any).Capacitor?.Plugins?.BatteryOptimization;
}

/**
 * Request the system to ignore battery optimizations for this app
 * Shows a system dialog asking user to whitelist the app
 */
export async function requestIgnoreBatteryOptimization(): Promise<{
  success: boolean;
  action?: 'requested' | 'already_ignored' | 'not_supported';
  message?: string;
}> {
  if (!isNativeApp()) {
    return { success: false, message: 'Only available in native app' };
  }

  try {
    const plugin = getBatteryOptimizationPlugin();
    if (plugin) {
      return await plugin.requestIgnoreBatteryOptimization();
    }
  } catch (error) {
    console.error('Failed to request battery optimization exemption:', error);
  }
  
  return { success: false, message: 'Plugin not available' };
}

/**
 * Check if app is currently ignoring battery optimizations
 */
export async function isIgnoringBatteryOptimizations(): Promise<boolean> {
  if (!isNativeApp()) {
    return false;
  }

  try {
    const plugin = getBatteryOptimizationPlugin();
    if (plugin) {
      const result = await plugin.isIgnoringBatteryOptimizations();
      return result.isIgnoring;
    }
  } catch (error) {
    console.error('Failed to check battery optimization status:', error);
  }
  
  return false;
}

/**
 * Open the system battery optimization settings list
 */
export async function openBatteryOptimizationSettings(): Promise<boolean> {
  if (!isNativeApp()) {
    return false;
  }

  try {
    const plugin = getBatteryOptimizationPlugin();
    if (plugin) {
      const result = await plugin.openBatteryOptimizationSettings();
      return result.success;
    }
  } catch (error) {
    console.error('Failed to open battery optimization settings:', error);
  }
  
  return false;
}

/**
 * Attempt to open manufacturer-specific battery optimization settings
 * Returns true if successful, false if not available
 */
export async function openBatterySettings(brand?: string): Promise<boolean> {
  if (!isNativeApp()) {
    console.log('Battery settings can only be opened in native app');
    return false;
  }

  try {
    const plugin = getBatteryOptimizationPlugin();
    if (plugin) {
      await plugin.openSettings({ brand: brand || 'generic' });
      return true;
    }
  } catch (error) {
    console.error('Failed to open battery settings:', error);
  }
  
  return false;
}
