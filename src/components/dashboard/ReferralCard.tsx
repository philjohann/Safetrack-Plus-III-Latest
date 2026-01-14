import { Share2, Copy, Check, Clock, CheckCircle2, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

interface Referral {
  id: string;
  referred_id: string;
  bonus_credited: boolean;
  created_at: string;
  referred_email?: string;
  referred_name?: string;
}

interface ReferralCardProps {
  referralCode: string;
  referralsUsed: number;
  maxReferrals: number;
  totalCreditsEarned: number;
  referrals?: Referral[];
}

export function ReferralCard({ referralCode, referralsUsed, maxReferrals, totalCreditsEarned, referrals = [] }: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [showReferrals, setShowReferrals] = useState(false);
  const percentage = (referralsUsed / maxReferrals) * 100;
  const isMaxed = referralsUsed >= maxReferrals;

  const referralLink = `${window.location.origin}/signup?ref=${referralCode}`;

  const pendingReferrals = referrals.filter(r => !r.bonus_credited);
  const completedReferrals = referrals.filter(r => r.bonus_credited);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Referral link copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please copy the link manually",
        variant: "destructive",
      });
    }
  };

  const shareViaWhatsApp = () => {
    const message = encodeURIComponent(`Join SafeTrack Plus III and get ₱100 signup bonus! Use my referral link: ${referralLink}`);
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  const shareViaMessenger = () => {
    window.open(`https://www.facebook.com/dialog/send?link=${encodeURIComponent(referralLink)}&app_id=YOUR_APP_ID&redirect_uri=${encodeURIComponent(window.location.origin)}`, '_blank');
  };

  if (isMaxed) {
    return null;
  }

  return (
    <Card variant="gradient" className="overflow-hidden relative w-full">
      <div className="absolute top-0 left-0 w-24 h-24 bg-accent/10 rounded-full blur-2xl -translate-y-1/2 -translate-x-1/2" />
      
      <CardHeader className="p-3 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
            <Share2 className="h-4 w-4 text-accent" />
            Referral Program
          </CardTitle>
          <Badge variant="accent" className="text-[10px]">₱15/referral</Badge>
        </div>
        <CardDescription className="text-[10px] sm:text-xs">
          Share with friends and earn ₱15 credits. They get ₱100 bonus!
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 p-3 pt-0">
        {/* Progress */}
        <div>
          <div className="flex items-center justify-between text-[10px] mb-1.5">
            <span className="text-muted-foreground">Referrals Used</span>
            <span className="font-semibold">{referralsUsed} / {maxReferrals}</span>
          </div>
          <Progress value={percentage} className="h-1.5" />
        </div>

        {/* Referral code */}
        <div className="p-2 rounded-lg bg-muted/50">
          <p className="text-[10px] text-muted-foreground mb-1">Your Code</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-sm font-mono font-bold tracking-wider truncate">{referralCode}</code>
            <Button variant="outline" size="icon" onClick={copyToClipboard} className="h-7 w-7">
              {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center p-2 rounded-lg bg-success/10">
            <p className="text-lg font-display font-bold text-success">₱{totalCreditsEarned}</p>
            <p className="text-[10px] text-muted-foreground">Earned</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-primary/10">
            <p className="text-lg font-display font-bold text-primary">{maxReferrals - referralsUsed}</p>
            <p className="text-[10px] text-muted-foreground">Slots Left</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-warning/10">
            <p className="text-lg font-display font-bold text-warning">{pendingReferrals.length}</p>
            <p className="text-[10px] text-muted-foreground">Pending</p>
          </div>
        </div>

        {/* Referrals List Toggle */}
        {referrals.length > 0 && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-xs h-8"
            onClick={() => setShowReferrals(!showReferrals)}
          >
            <Users className="h-3 w-3 mr-1.5" />
            {showReferrals ? 'Hide' : 'View'} Referrals ({referrals.length})
          </Button>
        )}

        {/* Referrals List */}
        {showReferrals && referrals.length > 0 && (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {pendingReferrals.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-medium text-warning flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Awaiting Email Verification
                </p>
                {pendingReferrals.map((ref) => (
                  <div 
                    key={ref.id} 
                    className="flex items-center justify-between p-2 rounded-md bg-warning/10 border border-warning/20"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {ref.referred_name || 'User'}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {ref.referred_email || 'Email hidden'}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[9px] shrink-0 ml-2 border-warning/30 text-warning">
                      Pending
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            
            {completedReferrals.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-medium text-success flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified & Credited
                </p>
                {completedReferrals.map((ref) => (
                  <div 
                    key={ref.id} 
                    className="flex items-center justify-between p-2 rounded-md bg-success/10 border border-success/20"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {ref.referred_name || 'User'}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {formatDistanceToNow(new Date(ref.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[9px] shrink-0 ml-2 border-success/30 text-success">
                      +₱15
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Share buttons */}
        <div className="flex gap-2">
          <Button variant="whatsapp" className="flex-1 h-8 text-xs" onClick={shareViaWhatsApp}>
            WhatsApp
          </Button>
          <Button variant="messenger" className="flex-1 h-8 text-xs" onClick={shareViaMessenger}>
            Messenger
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
