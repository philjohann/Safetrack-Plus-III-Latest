import { Wallet, Plus, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const MAX_BALANCE_CEILING = 1000;

interface BalanceCardProps {
  balance: number;
  maxBalance?: number;
  onTopUp: () => void;
}

export function BalanceCard({ balance, maxBalance = MAX_BALANCE_CEILING, onTopUp }: BalanceCardProps) {
  const effectiveMax = Math.min(maxBalance, MAX_BALANCE_CEILING);
  const percentage = (balance / effectiveMax) * 100;
  const inquiriesRemaining = Math.floor(balance / 1.5);

  return (
    <Card variant="gradient" className="overflow-hidden relative w-full">
      <div className="absolute top-0 right-0 w-20 h-20 bg-primary/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      
      <CardHeader className="flex flex-row items-center justify-between p-3 pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
          <Wallet className="h-4 w-4 text-primary" />
          Balance
        </CardTitle>
        <Button variant="hero" size="sm" onClick={onTopUp} className="h-7 text-xs px-2">
          <Plus className="h-3.5 w-3.5" />
          <span className="ml-1">Top Up</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3 p-3 pt-0">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-display font-bold">₱{balance.toFixed(2)}</span>
            <span className="text-[10px] text-muted-foreground">/ ₱{effectiveMax}</span>
          </div>
          <Progress value={Math.min(percentage, 100)} className="mt-2 h-1.5" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-0.5">
              <ArrowUpRight className="h-3 w-3 text-success" />
              Inquiries Left
            </div>
            <p className="text-lg font-display font-bold">{inquiriesRemaining}</p>
          </div>
          <div className="p-2 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-0.5">
              <ArrowDownRight className="h-3 w-3 text-warning" />
              Cost/Inquiry
            </div>
            <p className="text-lg font-display font-bold">₱0.99</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
