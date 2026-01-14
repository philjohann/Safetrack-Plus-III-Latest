import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Clock, CheckCircle2, XCircle, FileText, Image } from 'lucide-react';
import { ZoomableImage } from '@/components/ui/zoomable-image';

interface PaymentSubmission {
  id: string;
  reference_number: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  status: string;
  rejection_reason: string | null;
  screenshot_url: string | null;
  created_at: string;
}

interface PaymentSubmissionsCardProps {
  userId: string;
}

export function PaymentSubmissionsCard({ userId }: PaymentSubmissionsCardProps) {
  const [submissions, setSubmissions] = useState<PaymentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScreenshot, setSelectedScreenshot] = useState<PaymentSubmission | null>(null);

  useEffect(() => {
    fetchSubmissions();
    
    const channel = supabase
      .channel('payment-submissions-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payment_submissions',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchSubmissions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const fetchSubmissions = async () => {
    const { data, error } = await supabase
      .from('payment_submissions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (!error && data) {
      setSubmissions(data);
    }
    setLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="h-3 w-3 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-3 w-3 text-destructive" />;
      default:
        return <Clock className="h-3 w-3 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-[10px] px-1.5">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="text-[10px] px-1.5">Rejected</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px] px-1.5">Pending</Badge>;
    }
  };

  if (loading) {
    return (
      <Card className="w-full overflow-hidden">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <FileText className="h-4 w-4" />
            Payments
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <div className="text-center py-4 text-muted-foreground text-xs">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-sm flex items-center gap-1.5">
          <FileText className="h-4 w-4" />
          Payment History
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-0">
        {submissions.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-xs">No payment submissions yet</p>
            <p className="text-[10px] mt-0.5">Your payments will appear here</p>
          </div>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-1.5">
              {submissions.map((submission) => (
                <div 
                  key={submission.id} 
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {getStatusIcon(submission.status)}
                    <div className="min-w-0">
                      <p className="text-xs font-medium">₱{Number(submission.amount).toFixed(2)}</p>
                      <p className="text-[10px] text-muted-foreground truncate max-w-[100px]">
                        Ref: {submission.reference_number}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(submission.created_at), 'MMM d, h:mm a')}
                      </p>
                      {submission.status === 'rejected' && submission.rejection_reason && (
                        <p className="text-[10px] text-destructive mt-0.5 truncate max-w-[120px]">
                          {submission.rejection_reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {getStatusBadge(submission.status)}
                    {submission.screenshot_url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 px-1.5 text-[10px]"
                        onClick={() => setSelectedScreenshot(submission)}
                      >
                        <Image className="h-2.5 w-2.5 mr-0.5" />
                        View
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>

      <Dialog open={!!selectedScreenshot} onOpenChange={() => setSelectedScreenshot(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Image className="h-4 w-4" />
              Payment Screenshot
            </DialogTitle>
          </DialogHeader>
          {selectedScreenshot && (
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground">
                <p><strong>Amount:</strong> ₱{Number(selectedScreenshot.amount).toFixed(2)}</p>
                <p><strong>Reference:</strong> {selectedScreenshot.reference_number}</p>
                <p><strong>Method:</strong> <span className="capitalize">{selectedScreenshot.payment_method}</span></p>
              </div>
              
              {selectedScreenshot.screenshot_url && (
                <ZoomableImage
                  src={selectedScreenshot.screenshot_url}
                  alt="Payment screenshot"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
