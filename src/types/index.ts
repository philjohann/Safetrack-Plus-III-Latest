export interface TrackedDevice {
  id: string;
  name: string;
  phoneNumber: string;
  relationship: string;
  deviceToken?: string;
  lastLocation: {
    lat: number;
    lng: number;
    address: string;
    timestamp: Date;
  };
  geofence: {
    enabled: boolean;
    centerLat: number;
    centerLng: number;
    radiusKm: number;
  };
  isOnline: boolean;
  avatar?: string;
  // Device info fields
  deviceBrand?: string;
  deviceModel?: string;
  deviceOs?: string;
  deviceOsVersion?: string;
  deviceBrowser?: string;
  deviceType?: string;
  batteryLevel?: number;
  batteryCharging?: boolean;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  balance: number;
  maxBalance: number;
  trackedDevices: TrackedDevice[];
  maxDevices: number;
  referralCode: string;
  referralsUsed: number;
  maxReferrals: number;
  referralCredits: number;
}

export interface Transaction {
  id: string;
  type: 'topup' | 'inquiry' | 'referral_bonus' | 'signup_bonus';
  amount: number;
  description: string;
  timestamp: Date;
  status: 'completed' | 'pending' | 'failed';
}

export interface Referral {
  id: string;
  referredEmail: string;
  referredName: string;
  status: 'pending' | 'completed';
  creditEarned: number;
  timestamp: Date;
}
