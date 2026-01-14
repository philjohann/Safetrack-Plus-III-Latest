import { useState, useEffect } from 'react';

export interface DeviceInfo {
  brand: string;
  model: string;
  os: string;
  osVersion: string;
  browserName: string;
  browserVersion: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  isNative: boolean;
}

// Parse user agent to extract device information
function parseUserAgent(ua: string): DeviceInfo {
  const uaLower = ua.toLowerCase();
  
  // Detect OS and version
  let os = 'Unknown';
  let osVersion = '';
  
  if (/iphone|ipad|ipod/.test(uaLower)) {
    os = 'iOS';
    const match = ua.match(/OS (\d+[_\.]\d+[_\.]?\d*)/);
    osVersion = match ? match[1].replace(/_/g, '.') : '';
  } else if (/android/.test(uaLower)) {
    os = 'Android';
    const match = ua.match(/Android (\d+\.?\d*\.?\d*)/);
    osVersion = match ? match[1] : '';
  } else if (/windows/.test(uaLower)) {
    os = 'Windows';
    if (ua.includes('Windows NT 10.0')) osVersion = '10/11';
    else if (ua.includes('Windows NT 6.3')) osVersion = '8.1';
    else if (ua.includes('Windows NT 6.2')) osVersion = '8';
    else if (ua.includes('Windows NT 6.1')) osVersion = '7';
  } else if (/macintosh|mac os x/.test(uaLower)) {
    os = 'macOS';
    const match = ua.match(/Mac OS X (\d+[_\.]\d+[_\.]?\d*)/);
    osVersion = match ? match[1].replace(/_/g, '.') : '';
  } else if (/linux/.test(uaLower)) {
    os = 'Linux';
  }

  // Detect brand/manufacturer
  let brand = 'Unknown';
  
  if (/iphone|ipad|ipod|macintosh/.test(uaLower)) {
    brand = 'Apple';
  } else if (/samsung|sm-|galaxy/.test(uaLower)) {
    brand = 'Samsung';
  } else if (/huawei|honor/.test(uaLower)) {
    brand = 'Huawei';
  } else if (/xiaomi|redmi|poco|mi /.test(uaLower)) {
    brand = 'Xiaomi';
  } else if (/oppo|realme|oneplus/.test(uaLower)) {
    brand = 'OPPO/OnePlus';
  } else if (/vivo/.test(uaLower)) {
    brand = 'Vivo';
  } else if (/google|pixel/.test(uaLower)) {
    brand = 'Google';
  } else if (/motorola|moto/.test(uaLower)) {
    brand = 'Motorola';
  } else if (/nokia|hmd/.test(uaLower)) {
    brand = 'Nokia';
  } else if (/lg-|lge/.test(uaLower)) {
    brand = 'LG';
  } else if (/sony|xperia/.test(uaLower)) {
    brand = 'Sony';
  } else if (/asus|zenfone|rog/.test(uaLower)) {
    brand = 'ASUS';
  } else if (/htc/.test(uaLower)) {
    brand = 'HTC';
  } else if (/lenovo/.test(uaLower)) {
    brand = 'Lenovo';
  } else if (/infinix/.test(uaLower)) {
    brand = 'Infinix';
  } else if (/tecno/.test(uaLower)) {
    brand = 'Tecno';
  } else if (/zte/.test(uaLower)) {
    brand = 'ZTE';
  } else if (/alcatel/.test(uaLower)) {
    brand = 'Alcatel';
  } else if (/windows/.test(uaLower)) {
    brand = 'PC';
  }

  // Detect device model
  let model = 'Unknown';
  
  if (/iphone/.test(uaLower)) {
    model = 'iPhone';
    // Try to detect specific iPhone model from screen size (limited in web)
  } else if (/ipad/.test(uaLower)) {
    model = 'iPad';
  } else if (/ipod/.test(uaLower)) {
    model = 'iPod';
  } else if (/sm-([a-z0-9]+)/i.test(ua)) {
    const match = ua.match(/SM-([A-Z0-9]+)/i);
    model = match ? `Galaxy ${match[1]}` : 'Galaxy';
  } else if (/pixel (\d+[a-z]?)/i.test(ua)) {
    const match = ua.match(/Pixel (\d+[a-z]?)/i);
    model = match ? `Pixel ${match[1]}` : 'Pixel';
  } else if (/redmi[_ ]([a-z0-9 ]+)/i.test(ua)) {
    const match = ua.match(/Redmi[_ ]([A-Z0-9 ]+)/i);
    model = match ? `Redmi ${match[1].trim()}` : 'Redmi';
  } else if (/mi[_ ](\d+[a-z]*)/i.test(ua)) {
    const match = ua.match(/Mi[_ ](\d+[A-Z]*)/i);
    model = match ? `Mi ${match[1]}` : 'Mi';
  }

  // Detect browser
  let browserName = 'Unknown';
  let browserVersion = '';
  
  if (/edg\//.test(uaLower)) {
    browserName = 'Edge';
    const match = ua.match(/Edg\/(\d+\.?\d*)/);
    browserVersion = match ? match[1] : '';
  } else if (/opr\/|opera/.test(uaLower)) {
    browserName = 'Opera';
    const match = ua.match(/OPR\/(\d+\.?\d*)/);
    browserVersion = match ? match[1] : '';
  } else if (/chrome|crios/.test(uaLower)) {
    browserName = 'Chrome';
    const match = ua.match(/(?:Chrome|CriOS)\/(\d+\.?\d*)/);
    browserVersion = match ? match[1] : '';
  } else if (/safari/.test(uaLower) && !/chrome/.test(uaLower)) {
    browserName = 'Safari';
    const match = ua.match(/Version\/(\d+\.?\d*)/);
    browserVersion = match ? match[1] : '';
  } else if (/firefox|fxios/.test(uaLower)) {
    browserName = 'Firefox';
    const match = ua.match(/(?:Firefox|FxiOS)\/(\d+\.?\d*)/);
    browserVersion = match ? match[1] : '';
  }

  // Detect device type
  let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  
  if (/ipad|tablet|playbook|silk/.test(uaLower) || 
      (!/mobile/.test(uaLower) && /android/.test(uaLower))) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(uaLower)) {
    deviceType = 'mobile';
  }

  // Check if running in Capacitor/native context
  const isNative = !!(window as any).Capacitor?.isNativePlatform?.();

  return {
    brand,
    model,
    os,
    osVersion,
    browserName,
    browserVersion,
    deviceType,
    isNative
  };
}

// Hook to get native device info via Capacitor (if available)
export function useDeviceInfo(): DeviceInfo {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(() => {
    if (typeof navigator !== 'undefined') {
      return parseUserAgent(navigator.userAgent);
    }
    return {
      brand: 'Unknown',
      model: 'Unknown',
      os: 'Unknown',
      osVersion: '',
      browserName: 'Unknown',
      browserVersion: '',
      deviceType: 'desktop',
      isNative: false
    };
  });

  useEffect(() => {
    // Try to get native device info if Capacitor Device plugin is available
    const getNativeInfo = async () => {
      try {
        const Capacitor = (window as any).Capacitor;
        if (Capacitor?.isNativePlatform?.()) {
          // Try to dynamically import Capacitor Device plugin
          const { Device } = await import('@capacitor/device');
          const info = await Device.getInfo();
          
          setDeviceInfo(prev => ({
            ...prev,
            brand: info.manufacturer || prev.brand,
            model: info.model || prev.model,
            os: info.operatingSystem || prev.os,
            osVersion: info.osVersion || prev.osVersion,
            isNative: true
          }));
        }
      } catch (error) {
        // Capacitor Device plugin not available, use parsed user agent
        console.log('Native device info not available, using user agent parsing');
      }
    };

    getNativeInfo();
  }, []);

  return deviceInfo;
}

// Utility to get a friendly device summary
export function getDeviceSummary(info: DeviceInfo): string {
  if (info.brand === 'Unknown' && info.model === 'Unknown') {
    return `${info.os} ${info.osVersion} • ${info.browserName}`;
  }
  if (info.model !== 'Unknown' && info.brand !== 'Unknown') {
    return `${info.brand} ${info.model} • ${info.os} ${info.osVersion}`;
  }
  if (info.brand !== 'Unknown') {
    return `${info.brand} • ${info.os} ${info.osVersion}`;
  }
  return `${info.os} ${info.osVersion}`;
}
