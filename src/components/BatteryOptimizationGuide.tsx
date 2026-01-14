import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Battery,
  Settings,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Zap,
} from 'lucide-react';
import { 
  isNativeApp, 
  openBatterySettings, 
  requestIgnoreBatteryOptimization,
  isIgnoringBatteryOptimizations 
} from '@/utils/batteryOptimizationIntents';

interface BatteryOptimizationGuideProps {
  isOpen: boolean;
  onClose: () => void;
  deviceBrand?: string;
}

interface GuideStep {
  step: number;
  title: string;
  description: string;
}

const xiaomiGuide: GuideStep[] = [
  { step: 1, title: "Open Settings", description: "Go to Settings > Apps > Manage apps" },
  { step: 2, title: "Find SafeTrack", description: "Search for \"SafeTrack\" or find it in the list" },
  { step: 3, title: "Autostart", description: "Enable \"Autostart\" permission" },
  { step: 4, title: "Battery Saver", description: "Tap \"Battery saver\" and select \"No restrictions\"" },
  { step: 5, title: "Lock App", description: "Open recent apps, swipe down on SafeTrack to lock it" },
];

const oppoGuide: GuideStep[] = [
  { step: 1, title: "Open Settings", description: "Go to Settings > Battery" },
  { step: 2, title: "Power Saving", description: "Tap \"Power saving exemptions\" or \"App battery management\"" },
  { step: 3, title: "Find SafeTrack", description: "Find SafeTrack and set to \"Allow background activity\"" },
  { step: 4, title: "Auto-launch", description: "Go to Settings > App Management > Auto-launch and enable for SafeTrack" },
  { step: 5, title: "Lock App", description: "In recent apps, tap the three dots on SafeTrack and select \"Lock\"" },
];

const vivoGuide: GuideStep[] = [
  { step: 1, title: "Open iManager", description: "Open iManager app or go to Settings > Battery" },
  { step: 2, title: "Background Power", description: "Tap \"Background power consumption\" or \"High background power consumption\"" },
  { step: 3, title: "Allow SafeTrack", description: "Find SafeTrack and enable background power consumption" },
  { step: 4, title: "Autostart", description: "Go to Settings > More settings > Applications > Autostart and enable SafeTrack" },
  { step: 5, title: "Lock App", description: "In recent apps, swipe down on SafeTrack to lock it" },
];

const samsungGuide: GuideStep[] = [
  { step: 1, title: "Open Settings", description: "Go to Settings > Apps" },
  { step: 2, title: "Find SafeTrack", description: "Search for \"SafeTrack\" in the app list" },
  { step: 3, title: "Battery", description: "Tap \"Battery\" and select \"Unrestricted\"" },
  { step: 4, title: "Device Care", description: "Go to Settings > Device care > Battery > Background usage limits" },
  { step: 5, title: "Never Sleeping", description: "Add SafeTrack to \"Never sleeping apps\" list" },
];

const huaweiGuide: GuideStep[] = [
  { step: 1, title: "Open Settings", description: "Go to Settings > Apps > Apps" },
  { step: 2, title: "Find SafeTrack", description: "Find SafeTrack in the list" },
  { step: 3, title: "Battery", description: "Tap \"Battery\" and disable \"Power-intensive prompt\"" },
  { step: 4, title: "App Launch", description: "Go to Settings > Battery > App launch, find SafeTrack and set to \"Manage manually\" with all toggles ON" },
  { step: 5, title: "Lock App", description: "In recent apps, swipe down on SafeTrack to lock it" },
];

const genericGuide: GuideStep[] = [
  { step: 1, title: "Open Settings", description: "Go to your phone's Settings app" },
  { step: 2, title: "Battery Settings", description: "Look for Battery, Power, or Device Care settings" },
  { step: 3, title: "App Exceptions", description: "Find \"Battery optimization\" or \"App exceptions\"" },
  { step: 4, title: "Find SafeTrack", description: "Locate SafeTrack and disable battery optimization or set to \"Unrestricted\"" },
  { step: 5, title: "Autostart (if available)", description: "Enable autostart permission if your phone has this option" },
];

export function BatteryOptimizationGuide({ isOpen, onClose, deviceBrand }: BatteryOptimizationGuideProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isExempted, setIsExempted] = useState<boolean | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isRequestingExemption, setIsRequestingExemption] = useState(false);
  const isNative = isNativeApp();

  // Check battery optimization status when modal opens
  useEffect(() => {
    if (isOpen && isNative) {
      checkExemptionStatus();
    }
  }, [isOpen, isNative]);

  const checkExemptionStatus = async () => {
    setIsCheckingStatus(true);
    try {
      const status = await isIgnoringBatteryOptimizations();
      setIsExempted(status);
    } catch (error) {
      console.error('Failed to check exemption status:', error);
      setIsExempted(null);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleRequestExemption = async () => {
    setIsRequestingExemption(true);
    try {
      const result = await requestIgnoreBatteryOptimization();
      if (result.success) {
        if (result.action === 'already_ignored') {
          toast.success('App is already exempted from battery optimization');
          setIsExempted(true);
        } else if (result.action === 'requested') {
          toast.info('Please allow SafeTrack to run in the background');
          // Recheck status after a delay (user may have approved)
          setTimeout(checkExemptionStatus, 2000);
        }
      } else {
        toast.error(result.message || 'Could not request exemption');
      }
    } catch (error) {
      toast.error('Failed to request battery exemption');
    } finally {
      setIsRequestingExemption(false);
    }
  };

  const getBrandInfo = () => {
    const brand = (deviceBrand || '').toLowerCase();
    
    if (['xiaomi', 'redmi', 'poco', 'mi'].some(b => brand.includes(b))) {
      return { name: 'Xiaomi/Redmi/POCO', guide: xiaomiGuide, color: 'bg-orange-500', key: 'xiaomi' };
    }
    if (['oppo', 'realme', 'oneplus'].some(b => brand.includes(b))) {
      return { name: 'OPPO/Realme/OnePlus', guide: oppoGuide, color: 'bg-green-500', key: 'oppo' };
    }
    if (['vivo', 'iqoo'].some(b => brand.includes(b))) {
      return { name: 'Vivo/iQOO', guide: vivoGuide, color: 'bg-blue-500', key: 'vivo' };
    }
    if (brand.includes('samsung')) {
      return { name: 'Samsung', guide: samsungGuide, color: 'bg-indigo-500', key: 'samsung' };
    }
    if (['huawei', 'honor'].some(b => brand.includes(b))) {
      return { name: 'Huawei/Honor', guide: huaweiGuide, color: 'bg-red-500', key: 'huawei' };
    }
    return { name: 'Your Device', guide: genericGuide, color: 'bg-gray-500', key: 'generic' };
  };

  const brandInfo = getBrandInfo();

  const toggleStep = (step: number) => {
    setCompletedSteps(prev => 
      prev.includes(step) 
        ? prev.filter(s => s !== step)
        : [...prev, step]
    );
  };

  const handleOpenSettings = async () => {
    const success = await openBatterySettings(brandInfo.key);
    if (success) {
      toast.success('Opening battery settings...');
    } else {
      toast.info('Please follow the manual steps below');
    }
  };

  const allCompleted = completedSteps.length === brandInfo.guide.length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Battery className="h-5 w-5 text-primary" />
            Battery Optimization
          </DialogTitle>
          <DialogDescription>
            Follow these steps to ensure SafeTrack can track location in the background
          </DialogDescription>
        </DialogHeader>

        {/* Battery Exemption Status Indicator */}
        {isNative && (
          <div className={`p-3 rounded-lg border mb-4 ${
            isExempted === true 
              ? 'bg-success/10 border-success/30' 
              : isExempted === false 
                ? 'bg-warning/10 border-warning/30'
                : 'bg-muted/50 border-border'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isCheckingStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : isExempted === true ? (
                  <ShieldCheck className="h-4 w-4 text-success" />
                ) : isExempted === false ? (
                  <ShieldAlert className="h-4 w-4 text-warning" />
                ) : (
                  <Shield className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium">
                    {isCheckingStatus 
                      ? 'Checking status...' 
                      : isExempted === true 
                        ? 'Battery optimization disabled' 
                        : isExempted === false 
                          ? 'Battery optimization active'
                          : 'Unknown status'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isExempted === true 
                      ? 'SafeTrack can run in the background'
                      : isExempted === false
                        ? 'Background activity may be restricted'
                        : 'Tap to request exemption'}
                  </p>
                </div>
              </div>
              {!isExempted && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRequestExemption}
                  disabled={isRequestingExemption || isCheckingStatus}
                >
                  {isRequestingExemption ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <>
                      <Zap className="h-3 w-3 mr-1" />
                      Request
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Badge className={`${brandInfo.color} text-white`}>
              <Smartphone className="h-3 w-3 mr-1" />
              {brandInfo.name}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {completedSteps.length}/{brandInfo.guide.length} completed
            </span>
          </div>
          {isNative && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleOpenSettings}
            >
              <Settings className="h-3 w-3 mr-1" />
              Open Settings
            </Button>
          )}
        </div>

        <ScrollArea className="max-h-[45vh] pr-4">
          <div className="space-y-3">
            {brandInfo.guide.map((step) => (
              <button
                key={step.step}
                onClick={() => toggleStep(step.step)}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  completedSteps.includes(step.step)
                    ? 'bg-success/10 border-success/30'
                    : 'bg-muted/50 border-border hover:bg-muted'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    completedSteps.includes(step.step)
                      ? 'bg-success text-success-foreground'
                      : 'bg-primary text-primary-foreground'
                  }`}>
                    {completedSteps.includes(step.step) ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      step.step
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium text-sm ${
                      completedSteps.includes(step.step) ? 'line-through text-muted-foreground' : ''
                    }`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {step.description}
                    </p>
                  </div>
                  <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${
                    completedSteps.includes(step.step) ? 'rotate-90' : ''
                  }`} />
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>

        <div className="mt-4 space-y-3">
          {allCompleted && (
            <div className="p-3 rounded-lg bg-success/10 border border-success/30 text-center">
              <CheckCircle2 className="h-5 w-5 text-success mx-auto mb-1" />
              <p className="text-sm font-medium text-success">All steps completed!</p>
              <p className="text-xs text-muted-foreground">SafeTrack should now work in the background</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => window.open('https://dontkillmyapp.com/', '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              More Help
            </Button>
            <Button 
              variant="default" 
              className="flex-1"
              onClick={onClose}
            >
              {allCompleted ? 'Done' : 'Close'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
