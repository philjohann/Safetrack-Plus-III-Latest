import { TrackedDevice, UserAccount, Transaction, Referral } from '@/types';

export const mockTrackedDevices: TrackedDevice[] = [
  {
    id: '1',
    name: 'Maria Santos',
    phoneNumber: '+63 917 123 4567',
    relationship: 'Daughter',
    lastLocation: {
      lat: 14.5995,
      lng: 120.9842,
      address: 'Makati City, Metro Manila',
      timestamp: new Date(Date.now() - 5 * 60000),
    },
    geofence: {
      enabled: true,
      centerLat: 14.5547,
      centerLng: 121.0244,
      radiusKm: 5,
    },
    isOnline: true,
  },
  {
    id: '2',
    name: 'Juan Cruz',
    phoneNumber: '+63 918 234 5678',
    relationship: 'Son',
    lastLocation: {
      lat: 14.6507,
      lng: 121.0494,
      address: 'Quezon City, Metro Manila',
      timestamp: new Date(Date.now() - 15 * 60000),
    },
    geofence: {
      enabled: true,
      centerLat: 14.6507,
      centerLng: 121.0494,
      radiusKm: 3,
    },
    isOnline: true,
  },
  {
    id: '3',
    name: 'Ana Reyes',
    phoneNumber: '+63 919 345 6789',
    relationship: 'Wife',
    lastLocation: {
      lat: 14.5547,
      lng: 121.0244,
      address: 'Pasig City, Metro Manila',
      timestamp: new Date(Date.now() - 30 * 60000),
    },
    geofence: {
      enabled: false,
      centerLat: 14.5547,
      centerLng: 121.0244,
      radiusKm: 2,
    },
    isOnline: false,
  },
];

export const mockUser: UserAccount = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Roberto Garcia',
  balance: 150.5,
  maxBalance: 200,
  trackedDevices: mockTrackedDevices,
  maxDevices: 16,
  referralCode: 'SAFE2024RG',
  referralsUsed: 12,
  maxReferrals: 30,
  referralCredits: 1200,
};

export const mockTransactions: Transaction[] = [
  {
    id: 't1',
    type: 'topup',
    amount: 100,
    description: 'GCash Top-up',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60000),
    status: 'completed',
  },
  {
    id: 't2',
    type: 'inquiry',
    amount: -1.5,
    description: 'Location inquiry - Maria Santos',
    timestamp: new Date(Date.now() - 1 * 60 * 60000),
    status: 'completed',
  },
  {
    id: 't3',
    type: 'referral_bonus',
    amount: 100,
    description: 'Referral bonus - New signup',
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60000),
    status: 'completed',
  },
  {
    id: 't4',
    type: 'inquiry',
    amount: -1.5,
    description: 'Location inquiry - Juan Cruz',
    timestamp: new Date(Date.now() - 3 * 60 * 60000),
    status: 'completed',
  },
];

export const mockReferrals: Referral[] = [
  {
    id: 'r1',
    referredEmail: 'friend1@email.com',
    referredName: 'Carlos Mendoza',
    status: 'completed',
    creditEarned: 100,
    timestamp: new Date(Date.now() - 10 * 24 * 60 * 60000),
  },
  {
    id: 'r2',
    referredEmail: 'friend2@email.com',
    referredName: 'Elena Torres',
    status: 'completed',
    creditEarned: 100,
    timestamp: new Date(Date.now() - 8 * 24 * 60 * 60000),
  },
  {
    id: 'r3',
    referredEmail: 'friend3@email.com',
    referredName: 'Miguel Santos',
    status: 'pending',
    creditEarned: 0,
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60000),
  },
];
