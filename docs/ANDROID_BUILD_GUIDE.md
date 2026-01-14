# Android Native App Build Guide

This guide explains how to build the native Android app with the BatteryOptimization plugin for launching manufacturer-specific settings.

## Prerequisites

- [Android Studio](https://developer.android.com/studio) (latest version)
- Java Development Kit (JDK) 17 or higher
- Node.js 18+ and npm
- A physical Android device or emulator for testing

## Step 1: Export Project to GitHub

1. In Lovable, click the **GitHub** button in the top menu
2. Click **Connect to GitHub** and authorize the Lovable GitHub App
3. Select your GitHub account/organization
4. Click **Create Repository** to push your project code

## Step 2: Clone and Setup Locally

```bash
# Clone your repository
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# Install dependencies
npm install

# Build the web app
npm run build
```

## Step 3: Add Android Platform

```bash
# Add Android platform (if not already added)
npx cap add android

# Sync the web build to Android
npx cap sync android
```

## Step 4: Add the BatteryOptimization Plugin

### 4.1 Create Plugin Directory

Navigate to your Android project and create the plugin directory:

```bash
mkdir -p android/app/src/main/java/app/lovable/plugins
```

### 4.2 Copy Plugin File

Copy the `BatteryOptimizationPlugin.java` file from `android-plugin/` to the plugins directory:

```bash
cp android-plugin/BatteryOptimizationPlugin.java \
   android/app/src/main/java/app/lovable/plugins/
```

### 4.3 Update Package Name

Open `android/app/src/main/java/app/lovable/plugins/BatteryOptimizationPlugin.java` and update the package name to match your app:

```java
// Change this line at the top of the file:
package app.lovable.plugins;

// To match your app's package (check your AndroidManifest.xml):
package app.lovable.YOUR_PROJECT_ID.plugins;
```

## Step 5: Register Plugin in MainActivity

Open `android/app/src/main/java/app/lovable/YOUR_PROJECT_ID/MainActivity.java` and register the plugin:

```java
package app.lovable.YOUR_PROJECT_ID;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Import your plugin
import app.lovable.YOUR_PROJECT_ID.plugins.BatteryOptimizationPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register the plugin BEFORE calling super.onCreate()
        registerPlugin(BatteryOptimizationPlugin.class);
        
        super.onCreate(savedInstanceState);
    }
}
```

## Step 6: Build and Run

### Option A: Using Command Line

```bash
# Sync changes
npx cap sync android

# Run on connected device or emulator
npx cap run android
```

### Option B: Using Android Studio

```bash
# Open in Android Studio
npx cap open android
```

Then in Android Studio:
1. Wait for Gradle sync to complete
2. Select your device/emulator from the toolbar
3. Click the **Run** button (green play icon)

## Step 7: Configure for Production

### Update capacitor.config.ts

For production builds, remove or update the server URL:

```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.YOUR_PROJECT_ID',
  appName: 'SafeTrack',
  webDir: 'dist',
  // Remove or comment out for production:
  // server: {
  //   url: 'https://YOUR_PROJECT.lovableproject.com',
  //   cleartext: true
  // }
};

export default config;
```

### Generate Signed APK/AAB

1. In Android Studio, go to **Build > Generate Signed Bundle / APK**
2. Choose **Android App Bundle** (for Play Store) or **APK** (for direct distribution)
3. Create or select a keystore file
4. Complete the signing wizard

## Troubleshooting

### Plugin Not Found

If you get "Plugin not registered" errors:
1. Verify the package name matches in all files
2. Ensure `registerPlugin()` is called before `super.onCreate()`
3. Run `npx cap sync android` again

### Intent Errors on Specific Devices

Some manufacturers may have different package names for their settings apps. Check the device's logcat for the actual package/class names:

```bash
adb logcat | grep -i "battery\|autostart"
```

### Build Errors

```bash
# Clean and rebuild
cd android
./gradlew clean
cd ..
npx cap sync android
```

## Plugin API Reference

### `openSettings(options)`

Opens the manufacturer-specific battery optimization settings.

```typescript
const result = await BatteryOptimization.openSettings({ 
  brand: 'xiaomi' // Optional: 'xiaomi', 'samsung', 'oppo', 'vivo', 'huawei', 'generic'
});
console.log(result.success); // boolean
console.log(result.brand);   // detected device brand
```

### `getDeviceBrand()`

Returns information about the current device.

```typescript
const info = await BatteryOptimization.getDeviceBrand();
console.log(info.brand);  // e.g., 'xiaomi'
console.log(info.model);  // e.g., 'Redmi Note 10'
console.log(info.device); // e.g., 'sunny'
```

## Supported Manufacturers

| Brand | Settings Launched |
|-------|-------------------|
| Xiaomi/Redmi/POCO | MIUI Autostart Manager |
| Samsung | Device Care Battery Settings |
| OPPO/Realme/OnePlus | ColorOS Auto-launch Manager |
| Vivo/iQOO | Background Power Consumption |
| Huawei/Honor | App Launch Manager |
| Others | Android Battery Optimization |

## Additional Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Don't Kill My App](https://dontkillmyapp.com/) - Comprehensive battery optimization guides
- [Android Studio User Guide](https://developer.android.com/studio/intro)
