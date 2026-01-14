import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  History, 
  ArrowUpRight, 
  ArrowDownRight, 
  Gift, 
  MapPin,
  CreditCard,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  created_at: string;
  status?: string;
}

interface TransactionHistoryCardProps {
  transactions: Transaction[];
}

const getTransactionIcon = (type: string, amount: number) => {
  switch (type) {
    case 'topup':
      return <CreditCard className="h-3 w-3" />;
    case 'inquiry':
      return <MapPin className="h-3 w-3" />;
    case 'referral_bonus':
    case 'signup_bonus':
      return <Gift className="h-3 w-3" />;
    default:
      return amount > 0 
        ? <ArrowUpRight className="h-3 w-3" /> 
        : <ArrowDownRight className="h-3 w-3" />;
  }
};

const getTransactionColor = (type: string, amount: number) => {
  if (amount > 0) return 'bg-success/10 text-success';
  if (type === 'inquiry') return 'bg-primary/10 text-primary';
  return 'bg-muted text-muted-foreground';
};

const getTransactionLabel = (type: string): string => {
  switch (type) {
    case 'topup':
      return 'Top Up';
    case 'inquiry':
      return 'Location';
    case 'referral_bonus':
      return 'Referral';
    case 'signup_bonus':
      return 'Bonus';
    default:
      return type;
  }
};

export function TransactionHistoryCard({ transactions }: TransactionHistoryCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const displayedTransactions = isExpanded ? transactions : transactions.slice(0, 4);
  const hasMore = transactions.length > 4;

  const totalSpent = transactions
    .filter(t => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  
  const totalAdded = transactions
    .filter(t => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <History className="h-4 w-4 text-primary" />
            Transactions
          </div>
          <div className="flex gap-1.5 text-[10px] font-normal">
            <span className="text-success">+₱{totalAdded.toFixed(0)}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">-₱{totalSpent.toFixed(0)}</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-0">
        {transactions.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <History className="h-6 w-6 mx-auto mb-1.5 opacity-50" />
            <p className="text-xs">No transactions yet</p>
          </div>
        ) : (
          <>
            <ScrollArea className={isExpanded ? 'h-[240px]' : 'h-auto'}>
              <div className="space-y-1.5">
                {displayedTransactions.map((tx) => {
                  const amount = Number(tx.amount);
                  const isPositive = amount > 0;
                  
                  return (
                    <div 
                      key={tx.id} 
                      className="flex items-center gap-2 p-2 rounded-lg bg-muted/30"
                    >
                      <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${getTransactionColor(tx.type, amount)}`}>
                        {getTransactionIcon(tx.type, amount)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">
                          {tx.description || getTransactionLabel(tx.type)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(tx.created_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                      
                      <div className={`text-right shrink-0 text-xs font-semibold ${isPositive ? 'text-success' : 'text-foreground'}`}>
                        {isPositive ? '+' : ''}₱{Math.abs(amount).toFixed(2)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
            
            {hasMore && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-2 text-muted-foreground h-7 text-xs"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show All ({transactions.length})
                  </>
                )}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
