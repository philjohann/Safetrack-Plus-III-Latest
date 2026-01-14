import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.safetrackplus.app',
  appName: 'SafeTrack Plus',
  webDir: 'dist',
  server: {
    url: 'https://safetrackplus.website',
    cleartext: true
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#0c0f14',
      showSpinner: false,
      androidSpinnerStyle: 'small',
      spinnerColor: '#0ea5e9'
    }
  }
};

export default config;
