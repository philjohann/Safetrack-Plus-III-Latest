/**
 * Capacitor Plugin for Battery Optimization Settings
 * 
 * INSTALLATION INSTRUCTIONS:
 * 1. Export your Lovable project to GitHub
 * 2. Clone the repository locally
 * 3. Run: npx cap add android
 * 4. Copy this file to: android/app/src/main/java/app/lovable/[projectid]/plugins/
 * 5. Register the plugin in MainActivity.java
 * 6. Run: npx cap sync android
 * 7. Build with Android Studio
 */

package app.lovable.plugins;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BatteryOptimization")
public class BatteryOptimizationPlugin extends Plugin {

    @PluginMethod
    public void requestIgnoreBatteryOptimization(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager pm = (PowerManager) getActivity().getSystemService(Context.POWER_SERVICE);
                String packageName = getActivity().getPackageName();
                
                if (!pm.isIgnoringBatteryOptimizations(packageName)) {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + packageName));
                    getActivity().startActivity(intent);
                    
                    JSObject result = new JSObject();
                    result.put("success", true);
                    result.put("action", "requested");
                    call.resolve(result);
                } else {
                    JSObject result = new JSObject();
                    result.put("success", true);
                    result.put("action", "already_ignored");
                    call.resolve(result);
                }
            } else {
                JSObject result = new JSObject();
                result.put("success", false);
                result.put("action", "not_supported");
                result.put("message", "Battery optimization requires Android 6.0+");
                call.resolve(result);
            }
        } catch (Exception e) {
            JSObject result = new JSObject();
            result.put("success", false);
            result.put("error", e.getMessage());
            call.reject("Failed to request battery optimization exemption", e);
        }
    }

    @PluginMethod
    public void isIgnoringBatteryOptimizations(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager pm = (PowerManager) getActivity().getSystemService(Context.POWER_SERVICE);
                boolean isIgnoring = pm.isIgnoringBatteryOptimizations(getActivity().getPackageName());
                
                JSObject result = new JSObject();
                result.put("isIgnoring", isIgnoring);
                call.resolve(result);
            } else {
                JSObject result = new JSObject();
                result.put("isIgnoring", true); // Pre-M doesn't have this restriction
                call.resolve(result);
            }
        } catch (Exception e) {
            call.reject("Failed to check battery optimization status", e);
        }
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            getActivity().startActivity(intent);
            
            JSObject result = new JSObject();
            result.put("success", true);
            call.resolve(result);
        } catch (Exception e) {
            // Fallback to app settings
            try {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + getActivity().getPackageName()));
                getActivity().startActivity(intent);
                
                JSObject result = new JSObject();
                result.put("success", true);
                result.put("fallback", true);
                call.resolve(result);
            } catch (Exception e2) {
                call.reject("Failed to open battery settings", e2);
            }
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        String brand = call.getString("brand", "generic");
        String deviceBrand = Build.MANUFACTURER.toLowerCase();
        
        boolean success = false;
        
        try {
            switch (deviceBrand) {
                case "xiaomi":
                case "redmi":
                case "poco":
                    success = openXiaomiSettings();
                    break;
                case "samsung":
                    success = openSamsungSettings();
                    break;
                case "oppo":
                case "realme":
                case "oneplus":
                    success = openOppoSettings();
                    break;
                case "vivo":
                case "iqoo":
                    success = openVivoSettings();
                    break;
                case "huawei":
                case "honor":
                    success = openHuaweiSettings();
                    break;
                default:
                    success = openGenericSettings();
            }
        } catch (Exception e) {
            success = openGenericSettings();
        }

        JSObject result = new JSObject();
        result.put("success", success);
        result.put("brand", deviceBrand);
        call.resolve(result);
    }

    private boolean openXiaomiSettings() {
        try {
            Intent intent = new Intent("miui.intent.action.OP_AUTO_START");
            intent.addCategory(Intent.CATEGORY_DEFAULT);
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            try {
                Intent intent = new Intent();
                intent.setComponent(new ComponentName(
                    "com.miui.securitycenter",
                    "com.miui.permcenter.autostart.AutoStartManagementActivity"
                ));
                getActivity().startActivity(intent);
                return true;
            } catch (Exception e2) {
                return openGenericSettings();
            }
        }
    }

    private boolean openSamsungSettings() {
        try {
            Intent intent = new Intent();
            intent.setComponent(new ComponentName(
                "com.samsung.android.lool",
                "com.samsung.android.sm.battery.ui.BatteryActivity"
            ));
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            return openGenericSettings();
        }
    }

    private boolean openOppoSettings() {
        try {
            Intent intent = new Intent();
            intent.setComponent(new ComponentName(
                "com.coloros.safecenter",
                "com.coloros.safecenter.permission.startup.StartupAppListActivity"
            ));
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            try {
                Intent intent = new Intent();
                intent.setComponent(new ComponentName(
                    "com.oppo.safe",
                    "com.oppo.safe.permission.startup.StartupAppListActivity"
                ));
                getActivity().startActivity(intent);
                return true;
            } catch (Exception e2) {
                return openGenericSettings();
            }
        }
    }

    private boolean openVivoSettings() {
        try {
            Intent intent = new Intent();
            intent.setComponent(new ComponentName(
                "com.vivo.permissionmanager",
                "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"
            ));
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            return openGenericSettings();
        }
    }

    private boolean openHuaweiSettings() {
        try {
            Intent intent = new Intent();
            intent.setComponent(new ComponentName(
                "com.huawei.systemmanager",
                "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"
            ));
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            try {
                Intent intent = new Intent();
                intent.setComponent(new ComponentName(
                    "com.huawei.systemmanager",
                    "com.huawei.systemmanager.optimize.process.ProtectActivity"
                ));
                getActivity().startActivity(intent);
                return true;
            } catch (Exception e2) {
                return openGenericSettings();
            }
        }
    }

    private boolean openGenericSettings() {
        try {
            Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            try {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + getActivity().getPackageName()));
                getActivity().startActivity(intent);
                return true;
            } catch (Exception e2) {
                return false;
            }
        }
    }

    @PluginMethod
    public void getDeviceBrand(PluginCall call) {
        JSObject result = new JSObject();
        result.put("brand", Build.MANUFACTURER.toLowerCase());
        result.put("model", Build.MODEL);
        result.put("device", Build.DEVICE);
        call.resolve(result);
    }
}
