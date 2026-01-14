import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Smartphone, Copy, Check, QrCode } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';

export const RELATIONSHIP_OPTIONS = [
  { value: 'family', label: 'Family', color: 'bg-rose-500/20 text-rose-600 border-rose-500/30', icon: 'Heart' },
  { value: 'classmate', label: 'Classmate', color: 'bg-blue-500/20 text-blue-600 border-blue-500/30', icon: 'GraduationCap' },
  { value: 'co-worker', label: 'Co-worker', color: 'bg-amber-500/20 text-amber-600 border-amber-500/30', icon: 'Briefcase' },
  { value: 'church mate', label: 'Church Mate', color: 'bg-purple-500/20 text-purple-600 border-purple-500/30', icon: 'Church' },
  { value: 'friends', label: 'Friends', color: 'bg-green-500/20 text-green-600 border-green-500/30', icon: 'Users' },
  { value: 'tour group', label: 'Tour Group', color: 'bg-cyan-500/20 text-cyan-600 border-cyan-500/30', icon: 'MapPin' },
] as const;

interface AddDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  currentDeviceCount: number;
  maxDevices: number;
  onDeviceAdded: () => void;
}

export function AddDeviceModal({ 
  isOpen, 
  onClose, 
  userId, 
  currentDeviceCount, 
  maxDevices,
  onDeviceAdded 
}: AddDeviceModalProps) {
  const [deviceName, setDeviceName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [relationship, setRelationship] = useState('family');
  const [isLoading, setIsLoading] = useState(false);
  const [addedDevice, setAddedDevice] = useState<{ name: string; token: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!deviceName.trim() || !phoneNumber.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }

    if (currentDeviceCount >= maxDevices) {
      toast({
        title: "Device Limit Reached",
        description: `You can only track up to ${maxDevices} devices.`,
        variant: "destructive",
      });
      return;
    }

    // Validate phone number format (basic validation for PH numbers)
    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    if (cleanedPhone.length < 10 || cleanedPhone.length > 12) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('tracked_devices')
        .insert({
          user_id: userId,
          device_name: deviceName.trim(),
          phone_number: phoneNumber.trim(),
          relationship: relationship,
          is_active: true,
        })
        .select('device_token, device_name')
        .single();

      if (error) {
        throw error;
      }

      // Show the device token for sharing
      setAddedDevice({
        name: data.device_name,
        token: data.device_token
      });

      toast({
        title: "Device Added",
        description: `${deviceName} has been added. Share the registration link below.`,
      });

      setDeviceName('');
      setPhoneNumber('');
      setRelationship('family');
      onDeviceAdded();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add device. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setAddedDevice(null);
    setCopied(false);
    onClose();
  };

  const getRegistrationUrl = () => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/install-tracker?token=${addedDevice?.token}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getRegistrationUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Link Copied",
        description: "Share this link with the person who will install the tracker.",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please manually copy the link.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {addedDevice ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Check className="h-5 w-5 text-success" />
                Device Added Successfully
              </DialogTitle>
              <DialogDescription>
                Share this registration link with {addedDevice.name}'s owner to install the tracker app.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* QR Code */}
              <div className="flex justify-center p-4 bg-white rounded-lg">
                <QRCodeSVG
                  value={getRegistrationUrl()}
                  size={160}
                  level="M"
                  includeMargin
                />
              </div>

              {/* Copy Link */}
              <div className="space-y-2">
                <Label>Registration Link</Label>
                <div className="flex gap-2">
                  <Input
                    value={getRegistrationUrl()}
                    readOnly
                    className="text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyLink}
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  The person must open this link on their phone and complete registration.
                </p>
              </div>

              <Button className="w-full" onClick={handleClose}>
                Done
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-primary" />
                Add New Device
              </DialogTitle>
              <DialogDescription>
                Register a phone number to track. You can track up to {maxDevices} devices.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="deviceName">Device Name</Label>
                <Input
                  id="deviceName"
                  placeholder="e.g., Mom's Phone, Dad's Phone"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  disabled={isLoading}
                  maxLength={50}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  placeholder="e.g., 09171234567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  disabled={isLoading}
                  maxLength={15}
                />
                <p className="text-xs text-muted-foreground">
                  Enter the phone number of the device you want to track.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="relationship">Relationship</Label>
                <Select value={relationship} onValueChange={setRelationship} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select relationship" />
                  </SelectTrigger>
                  <SelectContent>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={handleClose} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    'Add Device'
                  )}
                </Button>
              </div>
            </form>

            <p className="text-xs text-muted-foreground text-center mt-2">
              {currentDeviceCount} of {maxDevices} devices registered
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
