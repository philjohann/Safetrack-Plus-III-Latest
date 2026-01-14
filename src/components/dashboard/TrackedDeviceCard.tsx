import { useState, useEffect } from 'react';
import { MapPin, Clock, Shield, Trash2, Settings, Loader2, Share2, Edit2, Heart, GraduationCap, Briefcase, Church, Users, History, Battery, BatteryCharging, BatteryLow, BatteryMedium, BatteryFull, BatteryWarning, Smartphone, Monitor, Tablet, Zap, QrCode, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TrackedDevice } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { RELATIONSHIP_OPTIONS } from './AddDeviceModal';

interface TrackedDeviceCardProps {
  device: TrackedDevice;
  onLocate: (device: TrackedDevice) => void;
  onDelete?: (deviceId: string) => void;
  onGeofenceSettings?: (device: TrackedDevice) => void;
  onShare?: (device: TrackedDevice) => void;
  onToggleActive?: (deviceId: string, isActive: boolean) => void;
  onRelationshipChange?: (deviceId: string, relationship: string) => void;
  onViewHistory?: (device: TrackedDevice) => void;
  onViewDetails?: (device: TrackedDevice) => void;
  isLocating?: boolean;
  isHighlighted?: boolean;
}

export function TrackedDeviceCard({ device, onLocate, onDelete, onGeofenceSettings, onShare, onToggleActive, onRelationshipChange, onViewHistory, onViewDetails, isLocating = false, isHighlighted = false }: TrackedDeviceCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isEditingRelationship, setIsEditingRelationship] = useState(false);
  const [isUpdatingRelationship, setIsUpdatingRelationship] = useState(false);
  const [lowBatteryAlerted, setLowBatteryAlerted] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const timeAgo = formatDistanceToNow(device.lastLocation.timestamp, { addSuffix: true });

  // Check if device needs pairing (no location data yet)
  const needsPairing = !device.lastLocation.lat || !device.lastLocation.lng || 
    (device.lastLocation.lat === 0 && device.lastLocation.lng === 0);

  // Generate installation URL with token
  const installUrl = `${window.location.origin}/install-tracker?token=${device.deviceToken}`;

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Link Copied!",
        description: "Share this with the person to install the tracker.",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  // Low battery alert
  useEffect(() => {
    if (device.batteryLevel !== undefined && device.batteryLevel <= 20 && !device.batteryCharging && !lowBatteryAlerted) {
      toast({
        title: "⚠️ Low Battery Alert",
        description: `${device.name}'s device battery is at ${device.batteryLevel}%. Ask them to charge soon.`,
        variant: "destructive",
      });
      setLowBatteryAlerted(true);
    } else if (device.batteryLevel !== undefined && device.batteryLevel > 20) {
      setLowBatteryAlerted(false);
    }
  }, [device.batteryLevel, device.batteryCharging, device.name, lowBatteryAlerted]);

  const getBatteryIcon = () => {
    if (device.batteryCharging) return <BatteryCharging className="h-4 w-4" />;
    if (device.batteryLevel === undefined) return <Battery className="h-4 w-4" />;
    if (device.batteryLevel >= 80) return <BatteryFull className="h-4 w-4" />;
    if (device.batteryLevel >= 40) return <BatteryMedium className="h-4 w-4" />;
    if (device.batteryLevel >= 20) return <BatteryLow className="h-4 w-4" />;
    return <BatteryWarning className="h-4 w-4" />;
  };

  const getBatteryColorClass = () => {
    if (device.batteryCharging) return 'text-primary';
    if (device.batteryLevel === undefined) return 'text-muted-foreground';
    if (device.batteryLevel >= 50) return 'text-success';
    if (device.batteryLevel >= 20) return 'text-warning';
    return 'text-destructive';
  };

  const getDeviceTypeIcon = () => {
    switch (device.deviceType) {
      case 'mobile': return <Smartphone className="h-3 w-3" />;
      case 'tablet': return <Tablet className="h-3 w-3" />;
      case 'desktop': return <Monitor className="h-3 w-3" />;
      default: return <Smartphone className="h-3 w-3" />;
    }
  };

  const handleToggleActive = async (checked: boolean) => {
    if (onToggleActive) {
      setIsToggling(true);
      await onToggleActive(device.id, checked);
      setIsToggling(false);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(device.id);
    }
    setShowDeleteDialog(false);
  };

  const handleRelationshipChange = async (newRelationship: string) => {
    setIsUpdatingRelationship(true);
    try {
      const { error } = await supabase
        .from('tracked_devices')
        .update({ relationship: newRelationship })
        .eq('id', device.id);

      if (error) throw error;

      if (onRelationshipChange) {
        onRelationshipChange(device.id, newRelationship);
      }
      
      toast({
        title: "Relationship Updated",
        description: `${device.name} is now marked as ${newRelationship}.`,
      });
      setIsEditingRelationship(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update relationship.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingRelationship(false);
    }
  };

  const getRelationshipOption = (value: string) => {
    return RELATIONSHIP_OPTIONS.find(o => o.value === value) || RELATIONSHIP_OPTIONS[0];
  };

  const RelationshipIcon = ({ iconName }: { iconName: string }) => {
    const iconMap: Record<string, React.ReactNode> = {
      'Heart': <Heart className="h-3 w-3" />,
      'GraduationCap': <GraduationCap className="h-3 w-3" />,
      'Briefcase': <Briefcase className="h-3 w-3" />,
      'Church': <Church className="h-3 w-3" />,
      'Users': <Users className="h-3 w-3" />,
      'MapPin': <MapPin className="h-3 w-3" />,
    };
    return <>{iconMap[iconName] || null}</>;
  };

  return (
    <>
      <Card variant="default" className={`group hover:shadow-md transition-all duration-300 cursor-pointer w-full overflow-hidden ${isHighlighted ? 'animate-highlight-fade ring-2 ring-primary ring-offset-2' : ''}`} onClick={() => onViewDetails?.(device)}>
        <CardContent className="p-3">
          <div className="flex items-start gap-2">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="h-9 w-9 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground font-display font-bold text-xs">
                {device.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${device.isOnline ? 'bg-success animate-pulse-glow' : 'bg-muted-foreground'}`} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 mb-0.5">
                <h3 className="font-semibold text-xs truncate max-w-[100px]">{device.name}</h3>
                <Badge variant={device.isOnline ? 'success' : 'muted'} className="text-[8px] px-1">
                  {device.isOnline ? 'On' : 'Off'}
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground truncate">{device.phoneNumber}</p>
              
              {/* Enable/Disable Toggle */}
              <div className="flex items-center gap-1 mt-1">
                <Switch
                  checked={device.isOnline}
                  onCheckedChange={handleToggleActive}
                  disabled={isToggling}
                  className="data-[state=checked]:bg-success scale-75"
                />
                <span className="text-[9px] text-muted-foreground">
                  {isToggling ? '...' : device.isOnline ? 'Tracking' : 'Off'}
                </span>
              </div>
            </div>

            {/* Right side */}
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              {isEditingRelationship ? (
                <Select 
                  value={device.relationship} 
                  onValueChange={handleRelationshipChange}
                  disabled={isUpdatingRelationship}
                >
                  <SelectTrigger className="h-5 text-[9px] w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value} className="text-xs">
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex items-center gap-0.5">
                  <Badge 
                    variant="outline" 
                    className={`text-[8px] gap-0.5 px-1 py-0 ${getRelationshipOption(device.relationship).color}`}
                  >
                    <RelationshipIcon iconName={getRelationshipOption(device.relationship).icon} />
                  </Badge>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-4 w-4 text-muted-foreground hover:text-foreground"
                    onClick={(e) => { e.stopPropagation(); setIsEditingRelationship(true); }}
                  >
                    <Edit2 className="h-2 w-2" />
                  </Button>
                </div>
              )}
              {device.geofence.enabled && (
                <Shield className="h-3.5 w-3.5 text-primary" />
              )}
            </div>
          </div>

          {/* Registration Token Section */}
          {device.deviceToken && (
            <div className="mt-2 p-2 rounded-lg bg-gradient-to-br from-accent/10 to-accent/5 border border-accent/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="h-5 w-5 rounded-full bg-accent/20 flex items-center justify-center">
                    <QrCode className="h-3 w-3 text-accent-foreground" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-medium text-muted-foreground">Registration Token</span>
                    <code className="text-[11px] font-mono font-bold text-foreground tracking-wide">{device.deviceToken}</code>
                  </div>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(device.deviceToken || '');
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                          toast({
                            title: "Token Copied!",
                            description: "Share this token with the tracker app.",
                          });
                        }}
                      >
                        {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">Copy token</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          )}

          {/* QR Code Pairing Section */}
          {needsPairing ? (
            <div className="mt-2 p-2 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1">
                  <QrCode className="h-3 w-3 text-primary" />
                  <span className="text-[10px] font-medium text-primary">Install Tracker</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1"
                  onClick={(e) => { e.stopPropagation(); setShowQRCode(!showQRCode); }}
                >
                  {showQRCode ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </Button>
              </div>
              
              {showQRCode && (
                <div className="space-y-2">
                  <div className="flex justify-center p-2 bg-white rounded">
                    <QRCodeSVG value={installUrl} size={80} level="H" includeMargin fgColor="#0c0f14" bgColor="#ffffff" />
                  </div>
                  <p className="text-[9px] text-center text-muted-foreground">Scan to install</p>
                  <Button variant="outline" size="sm" className="w-full h-6 text-[10px]" onClick={handleCopyLink}>
                    {copied ? <><Check className="h-3 w-3 mr-1 text-success" />Copied!</> : <><Copy className="h-3 w-3 mr-1" />Copy Link</>}
                  </Button>
                </div>
              )}
              {!showQRCode && <p className="text-[9px] text-muted-foreground">Tap to show QR</p>}
            </div>
          ) : (
            <div className="mt-2 p-2 rounded-lg bg-muted/50">
              <div className="flex items-start gap-1.5">
                <MapPin className="h-3 w-3 text-primary mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-medium truncate">{device.lastLocation.address}</p>
                  <div className="flex items-center gap-1 text-[9px] text-muted-foreground mt-0.5">
                    <Clock className="h-2.5 w-2.5" />
                    {timeAgo}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Device Info & Battery */}
          {(device.deviceBrand || device.batteryLevel !== undefined) && (
            <div className="mt-2 p-2 rounded-lg bg-muted/30 border border-border/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                  {getDeviceTypeIcon()}
                  <span className="truncate max-w-[70px]">
                    {device.deviceBrand || 'Unknown'}
                  </span>
                </div>
                {device.batteryLevel !== undefined && (
                  <div className={`flex items-center gap-0.5 text-[9px] font-medium ${getBatteryColorClass()}`}>
                    {getBatteryIcon()}
                    <span>{device.batteryLevel}%</span>
                    {device.batteryCharging && <Zap className="h-2.5 w-2.5" />}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-2 flex gap-1" onClick={(e) => e.stopPropagation()}>
            <Button 
              variant="hero" 
              size="sm" 
              className="flex-1 h-7 text-[10px]" 
              onClick={(e) => { e.stopPropagation(); onLocate(device); }}
              disabled={isLocating}
            >
              {isLocating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="ml-1">₱0.99</span>
                </>
              )}
            </Button>
            {onViewHistory && (
              <Button 
                variant="secondary" 
                size="sm" 
                className="flex-1 min-w-[100px] h-8 sm:h-9 text-xs sm:text-sm"
                onClick={(e) => { e.stopPropagation(); onViewHistory(device); }}
              >
                <History className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="ml-1">₱1.90</span>
              </Button>
            )}
            {onGeofenceSettings && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={(e) => { e.stopPropagation(); onGeofenceSettings(device); }}
                title="Geofence Settings"
                className="h-8 w-8 sm:h-9 sm:w-9 p-0"
              >
                <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Button>
            )}
            {onShare && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={(e) => { e.stopPropagation(); onShare(device); }}
                title="Share Registration Link"
                className="h-8 w-8 sm:h-9 sm:w-9 p-0"
              >
                <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Button>
            )}
            {onDelete && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={(e) => { e.stopPropagation(); setShowDeleteDialog(true); }}
                className="text-destructive hover:bg-destructive hover:text-destructive-foreground h-8 w-8 sm:h-9 sm:w-9 p-0"
                title="Delete Device"
              >
                <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Device</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{device.name}" from your tracked devices? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
