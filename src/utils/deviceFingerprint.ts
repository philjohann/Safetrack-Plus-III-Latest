/**
 * Generates a device fingerprint hash based on various browser/device characteristics
 * This is used to identify devices and prevent referral abuse
 */
export async function generateDeviceFingerprint(): Promise<string> {
  const components: string[] = [];

  // Screen properties
  components.push(`screen:${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`);
  components.push(`availScreen:${window.screen.availWidth}x${window.screen.availHeight}`);
  
  // Timezone
  components.push(`tz:${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
  components.push(`tzOffset:${new Date().getTimezoneOffset()}`);
  
  // Language
  components.push(`lang:${navigator.language}`);
  components.push(`langs:${navigator.languages?.join(',') || navigator.language}`);
  
  // Platform info
  components.push(`platform:${navigator.platform}`);
  components.push(`vendor:${navigator.vendor}`);
  components.push(`cpuCores:${navigator.hardwareConcurrency || 'unknown'}`);
  components.push(`deviceMemory:${(navigator as any).deviceMemory || 'unknown'}`);
  components.push(`maxTouchPoints:${navigator.maxTouchPoints || 0}`);
  
  // WebGL fingerprint
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl && gl instanceof WebGLRenderingContext) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        components.push(`glVendor:${gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)}`);
        components.push(`glRenderer:${gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)}`);
      }
    }
  } catch (e) {
    components.push('webgl:unavailable');
  }
  
  // Canvas fingerprint
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillStyle = '#f60';
      ctx.fillRect(0, 0, 100, 50);
      ctx.fillStyle = '#069';
      ctx.fillText('LocatSafe fingerprint', 2, 15);
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('LocatSafe fingerprint', 4, 17);
      components.push(`canvas:${canvas.toDataURL().slice(-50)}`);
    }
  } catch (e) {
    components.push('canvas:unavailable');
  }
  
  // Audio fingerprint (simplified)
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    components.push(`audioSampleRate:${audioContext.sampleRate}`);
    audioContext.close();
  } catch (e) {
    components.push('audio:unavailable');
  }
  
  // Storage test
  try {
    localStorage.setItem('fp_test', 'test');
    localStorage.removeItem('fp_test');
    components.push('localStorage:available');
  } catch (e) {
    components.push('localStorage:unavailable');
  }
  
  try {
    sessionStorage.setItem('fp_test', 'test');
    sessionStorage.removeItem('fp_test');
    components.push('sessionStorage:available');
  } catch (e) {
    components.push('sessionStorage:unavailable');
  }
  
  // Combine and hash
  const fingerprintString = components.join('|');
  const hash = await hashString(fingerprintString);
  
  return hash;
}

/**
 * Creates a SHA-256 hash of the input string
 */
async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Collects device info for logging purposes
 */
export function collectDeviceInfo(): Record<string, string> {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    colorDepth: String(window.screen.colorDepth),
    hardwareConcurrency: String(navigator.hardwareConcurrency || 'unknown'),
    maxTouchPoints: String(navigator.maxTouchPoints || 0),
  };
}
