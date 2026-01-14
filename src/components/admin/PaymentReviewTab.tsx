import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, Eye, Clock, Search, Image, ArrowLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ZoomableImage } from '@/components/ui/zoomable-image';

interface PaymentSubmission {
  id: string;
  user_id: string;
  reference_number: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  notes: string | null;
  screenshot_url: string | null;
  status: string;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

interface PaymentReviewTabProps {
  adminId: string;
  adminName: string;
  onPaymentProcessed: () => void;
}

export function PaymentReviewTab({ adminId, adminName, onPaymentProcessed }: PaymentReviewTabProps) {
  const [submissions, setSubmissions] = useState<PaymentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<PaymentSubmission | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    setLoading(true);
    
    // Fetch submissions with user info
    const { data: submissionsData, error } = await supabase
      .from('payment_submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching submissions:', error);
      setLoading(false);
      return;
    }

    // Fetch user profiles for each submission
    if (submissionsData && submissionsData.length > 0) {
      const userIds = [...new Set(submissionsData.map(s => s.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      
      const enrichedSubmissions = submissionsData.map(s => ({
        ...s,
        user_email: profileMap.get(s.user_id)?.email || 'Unknown',
        user_name: profileMap.get(s.user_id)?.full_name || 'Unknown',
      }));

      setSubmissions(enrichedSubmissions);
    } else {
      setSubmissions([]);
    }
    
    setLoading(false);
  };

  const handleApprove = async () => {
    if (!selectedSubmission) return;

    setProcessing(true);
    try {
      // Get current user balance for audit log
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('balance')
        .eq('id', selectedSubmission.user_id)
        .single();

      if (profileError) throw profileError;

      const currentBalance = Number(profile.balance);
      const newBalance = Math.min(currentBalance + Number(selectedSubmission.amount), 1000);

      // Update submission status - the database trigger will handle:
      // 1. Updating user balance (capped at ₱1000)
      // 2. Creating transaction record
      // 3. Creating user notification
      const { error: updateError } = await supabase
        .from('payment_submissions')
        .update({
          status: 'approved',
          reviewed_by: adminId,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', selectedSubmission.id);

      if (updateError) throw updateError;

      // Create audit log (not handled by trigger)
      const { error: auditError } = await supabase
        .from('wallet_audit_logs')
        .insert({
          user_id: selectedSubmission.user_id,
          admin_id: adminId,
          admin_name: adminName,
          previous_balance: currentBalance,
          new_balance: newBalance,
          change_amount: newBalance - currentBalance,
          reason: `Payment approved - Ref: ${selectedSubmission.reference_number}`,
          related_submission_id: selectedSubmission.id,
        });

      if (auditError) console.error('Audit log error:', auditError);

      toast.success('Payment approved successfully');
      setSelectedSubmission(null);
      fetchSubmissions();
      onPaymentProcessed();
    } catch (error: any) {
      console.error('Approval error:', error);
      toast.error('Failed to approve payment: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedSubmission || !rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('payment_submissions')
        .update({
          status: 'rejected',
          reviewed_by: adminId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectionReason.trim(),
        })
        .eq('id', selectedSubmission.id);

      if (error) throw error;

      // Create user notification
      await supabase
        .from('user_notifications')
        .insert({
          user_id: selectedSubmission.user_id,
          title: 'Payment Rejected',
          message: `Your payment of ₱${Number(selectedSubmission.amount).toFixed(2)} was rejected. Reason: ${rejectionReason.trim()}`,
          type: 'error',
        });

      toast.success('Payment rejected');
      setSelectedSubmission(null);
      setRejectionReason('');
      fetchSubmissions();
      onPaymentProcessed();
    } catch (error: any) {
      console.error('Rejection error:', error);
      toast.error('Failed to reject payment: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const filteredSubmissions = submissions.filter(s => {
    const matchesSearch = 
      s.reference_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.user_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || s.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const pendingCount = submissions.filter(s => s.status === 'pending').length;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              Payment Submissions
              {pendingCount > 0 && (
                <Badge variant="destructive">{pendingCount} pending</Badge>
              )}
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                variant={filterStatus === 'pending' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilterStatus('pending')}
              >
                Pending
              </Button>
              <Button 
                variant={filterStatus === 'approved' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilterStatus('approved')}
              >
                Approved
              </Button>
              <Button 
                variant={filterStatus === 'rejected' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilterStatus('rejected')}
              >
                Rejected
              </Button>
              <Button 
                variant={filterStatus === 'all' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilterStatus('all')}
              >
                All
              </Button>
            </div>
          </div>
          <div className="relative max-w-sm mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by reference or user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No payment submissions found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Screenshot</TableHead>
                    <TableHead>Payment Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{submission.user_name}</p>
                          <p className="text-xs text-muted-foreground">{submission.user_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {submission.reference_number}
                        </code>
                      </TableCell>
                      <TableCell className="font-semibold">
                        ₱{Number(submission.amount).toFixed(2)}
                      </TableCell>
                      <TableCell className="capitalize">{submission.payment_method}</TableCell>
                      <TableCell>
                        {submission.screenshot_url ? (
                          <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
                            <Image className="h-3 w-3 mr-1" />
                            Attached
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {format(new Date(submission.payment_date), 'MMM d, yyyy h:mm a')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            submission.status === 'approved'
                              ? 'default'
                              : submission.status === 'rejected'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className={submission.status === 'approved' ? 'bg-green-500' : ''}
                        >
                          {submission.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                          {submission.status === 'approved' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {submission.status === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
                          {submission.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(submission.created_at), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedSubmission(submission)}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          {submission.status === 'pending' ? 'Review' : 'View'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Modal */}
      <Dialog open={!!selectedSubmission} onOpenChange={() => {
        setSelectedSubmission(null);
        setRejectionReason('');
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSelectedSubmission(null);
                  setRejectionReason('');
                }}
                className="h-8 w-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <DialogTitle>Review Payment Submission</DialogTitle>
            </div>
          </DialogHeader>
          {selectedSubmission && (
            <ScrollArea className="flex-1 min-h-0 overflow-auto">
              <div className="space-y-4 py-4 px-6">
                <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">User</Label>
                  <p className="font-medium">{selectedSubmission.user_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedSubmission.user_email}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Amount</Label>
                  <p className="font-bold text-xl text-primary">
                    ₱{Number(selectedSubmission.amount).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Reference Number</Label>
                  <p className="font-mono">{selectedSubmission.reference_number}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Payment Method</Label>
                  <p className="capitalize">{selectedSubmission.payment_method}</p>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Payment Date</Label>
                <p>{format(new Date(selectedSubmission.payment_date), 'MMMM d, yyyy h:mm a')}</p>
              </div>

              {selectedSubmission.notes && (
                <div>
                  <Label className="text-muted-foreground">Notes</Label>
                  <p className="text-sm">{selectedSubmission.notes}</p>
                </div>
              )}

              {/* Screenshot Preview */}
              {selectedSubmission.screenshot_url && (
                <div>
                  <Label className="text-muted-foreground flex items-center gap-2 mb-2">
                    <Image className="h-4 w-4" />
                    Payment Screenshot
                  </Label>
                  <ZoomableImage
                    src={selectedSubmission.screenshot_url}
                    alt="Payment screenshot"
                  />
                </div>
              )}

              <div>
                <Label className="text-muted-foreground">Status</Label>
                <Badge
                  variant={
                    selectedSubmission.status === 'approved'
                      ? 'default'
                      : selectedSubmission.status === 'rejected'
                      ? 'destructive'
                      : 'secondary'
                  }
                  className={selectedSubmission.status === 'approved' ? 'bg-green-500' : ''}
                >
                  {selectedSubmission.status}
                </Badge>
              </div>

              {selectedSubmission.status === 'pending' && (
                <div className="space-y-2">
                  <Label htmlFor="rejection-reason">Rejection Reason (if rejecting)</Label>
                  <Textarea
                    id="rejection-reason"
                    placeholder="Enter reason for rejection..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  />
                </div>
              )}
              </div>
            </ScrollArea>
          )}
          <DialogFooter className="px-6 py-4 border-t shrink-0">
            {selectedSubmission?.status === 'pending' && (
              <>
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={processing || !rejectionReason.trim()}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button onClick={handleApprove} disabled={processing}>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  {processing ? 'Processing...' : 'Approve'}
                </Button>
              </>
            )}
            {selectedSubmission?.status !== 'pending' && (
              <Button variant="outline" onClick={() => setSelectedSubmission(null)}>
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
