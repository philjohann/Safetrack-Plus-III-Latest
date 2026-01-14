import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';
import { useAdminRole } from '@/hooks/useAdminRole';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Users, 
  Smartphone, 
  CreditCard, 
  TrendingUp,
  Search,
  ArrowLeft,
  RefreshCw,
  Shield,
  Pencil,
  FileCheck,
  History,
  Trash2
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { PaymentReviewTab } from '@/components/admin/PaymentReviewTab';
import { WalletAuditTab } from '@/components/admin/WalletAuditTab';
import { DeviceFingerprintsTab } from '@/components/admin/DeviceFingerprintsTab';

interface UserProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  balance: number;
  referral_code: string | null;
  created_at: string;
}

interface Transaction {
  id: string;
  user_id: string;
  type: string;
  amount: number;
  description: string | null;
  status: string;
  created_at: string;
}

interface TrackedDevice {
  id: string;
  user_id: string;
  device_name: string;
  phone_number: string;
  is_active: boolean;
  created_at: string;
}

interface BalanceAdjustment {
  userId: string;
  userName: string;
  currentBalance: number;
}

export default function Admin() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdminRole();
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [devices, setDevices] = useState<TrackedDevice[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'payments' | 'users' | 'transactions' | 'devices' | 'audit' | 'fingerprints'>('payments');
  
  // Balance adjustment state
  const [balanceAdjustment, setBalanceAdjustment] = useState<BalanceAdjustment | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState('');
  const [adjustmentType, setAdjustmentType] = useState<'add' | 'subtract' | 'set'>('add');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBalance: 0,
    totalDevices: 0,
    totalTransactions: 0
  });

  const MAX_BALANCE = 1000;

  useEffect(() => {
    if (!authLoading && !adminLoading) {
      if (!user || !isAdmin) {
        navigate('/dashboard');
      } else {
        fetchData();
        fetchPendingPayments();
      }
    }
  }, [user, isAdmin, authLoading, adminLoading, navigate]);

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch all profiles
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    // Fetch all transactions
    const { data: transactionsData } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    
    // Fetch all devices
    const { data: devicesData } = await supabase
      .from('tracked_devices')
      .select('*')
      .order('created_at', { ascending: false });

    if (profilesData) setUsers(profilesData);
    if (transactionsData) setTransactions(transactionsData);
    if (devicesData) setDevices(devicesData);

    // Calculate stats
    setStats({
      totalUsers: profilesData?.length || 0,
      totalBalance: profilesData?.reduce((sum, u) => sum + Number(u.balance), 0) || 0,
      totalDevices: devicesData?.length || 0,
      totalTransactions: transactionsData?.length || 0
    });

    setLoading(false);
  };

  const fetchPendingPayments = async () => {
    const { count } = await supabase
      .from('payment_submissions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');
    
    setPendingPayments(count || 0);
  };

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTransactions = transactions.filter(t =>
    t.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDevices = devices.filter(d =>
    d.device_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.phone_number.includes(searchTerm)
  );

  const openBalanceModal = (userProfile: UserProfile) => {
    setBalanceAdjustment({
      userId: userProfile.id,
      userName: userProfile.full_name || userProfile.email || 'Unknown User',
      currentBalance: Number(userProfile.balance),
    });
    setAdjustmentAmount('');
    setAdjustmentType('add');
    setAdjustmentReason('');
  };

  const handleAdjustBalance = async () => {
    if (!balanceAdjustment || !adjustmentAmount || !adjustmentReason.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    const amount = parseFloat(adjustmentAmount);
    if (isNaN(amount) || amount < 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    let newBalance: number;
    switch (adjustmentType) {
      case 'add':
        newBalance = Math.min(balanceAdjustment.currentBalance + amount, MAX_BALANCE);
        break;
      case 'subtract':
        newBalance = Math.max(balanceAdjustment.currentBalance - amount, 0);
        break;
      case 'set':
        newBalance = Math.min(Math.max(amount, 0), MAX_BALANCE);
        break;
      default:
        return;
    }

    setAdjusting(true);
    try {
      // Update profile balance
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', balanceAdjustment.userId);

      if (profileError) throw profileError;

      const changeAmount = newBalance - balanceAdjustment.currentBalance;
      const adminName = profile?.full_name || profile?.email || 'Admin';

      // Create audit log
      const { error: auditError } = await supabase
        .from('wallet_audit_logs')
        .insert({
          user_id: balanceAdjustment.userId,
          admin_id: user!.id,
          admin_name: adminName,
          previous_balance: balanceAdjustment.currentBalance,
          new_balance: newBalance,
          change_amount: changeAmount,
          reason: adjustmentReason.trim(),
        });

      if (auditError) console.error('Audit log error:', auditError);

      // Create transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: balanceAdjustment.userId,
          type: 'admin_adjustment',
          amount: changeAmount,
          description: `Admin adjustment: ${adjustmentReason}`,
          status: 'completed',
        });

      if (transactionError) console.error('Transaction error:', transactionError);

      // Create notification for user
      await supabase
        .from('user_notifications')
        .insert({
          user_id: balanceAdjustment.userId,
          title: 'Balance Updated',
          message: `Your balance has been ${changeAmount >= 0 ? 'increased' : 'decreased'} by ₱${Math.abs(changeAmount).toFixed(2)}. New balance: ₱${newBalance.toFixed(2)}. Reason: ${adjustmentReason}`,
          type: changeAmount >= 0 ? 'success' : 'warning',
        });

      toast.success('Balance adjusted successfully');
      setBalanceAdjustment(null);
      fetchData();
    } catch (error: any) {
      toast.error('Failed to adjust balance: ' + error.message);
    } finally {
      setAdjusting(false);
    }
  };

  const handleSyncAllBalances = async () => {
    setSyncing(true);
    try {
      // Get all users with their approved payments
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, balance');

      if (profilesError) throw profilesError;

      let syncedCount = 0;
      let changedCount = 0;

      for (const profileData of profiles || []) {
        // Calculate expected balance from transactions
        const { data: transactions, error: txError } = await supabase
          .from('transactions')
          .select('type, amount')
          .eq('user_id', profileData.id)
          .eq('status', 'completed');

        if (txError) continue;

        let calculatedBalance = 0;
        for (const tx of transactions || []) {
          if (['signup_bonus', 'referral_bonus', 'top_up', 'credit', 'admin_adjustment'].includes(tx.type)) {
            calculatedBalance += Number(tx.amount);
          } else if (['deduction', 'inquiry'].includes(tx.type)) {
            calculatedBalance -= Number(tx.amount);
          }
        }

        // Cap at max balance
        calculatedBalance = Math.min(Math.max(calculatedBalance, 0), MAX_BALANCE);

        // Update if different
        if (Math.abs(calculatedBalance - Number(profileData.balance)) > 0.01) {
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ balance: calculatedBalance, updated_at: new Date().toISOString() })
            .eq('id', profileData.id);

          if (!updateError) {
            changedCount++;
            
            // Log the sync adjustment
            await supabase.from('wallet_audit_logs').insert({
              user_id: profileData.id,
              admin_id: user!.id,
              admin_name: profile?.full_name || profile?.email || 'Admin',
              previous_balance: Number(profileData.balance),
              new_balance: calculatedBalance,
              change_amount: calculatedBalance - Number(profileData.balance),
              reason: 'Balance sync - recalculated from transaction history',
            });
          }
        }
        syncedCount++;
      }

      toast.success(`Synced ${syncedCount} users. ${changedCount} balances were corrected.`);
      fetchData();
    } catch (error: any) {
      toast.error('Failed to sync balances: ' + error.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    setDeleting(true);
    try {
      const userId = userToDelete.id;

      // Delete in order to avoid foreign key constraints
      // 1. Delete location history (via tracked_devices)
      const { data: userDevices } = await supabase
        .from('tracked_devices')
        .select('id')
        .eq('user_id', userId);
      
      if (userDevices && userDevices.length > 0) {
        const deviceIds = userDevices.map(d => d.id);
        await supabase.from('location_history').delete().in('device_id', deviceIds);
      }

      // 2. Delete tracked devices
      await supabase.from('tracked_devices').delete().eq('user_id', userId);

      // 3. Delete wallet audit logs
      await supabase.from('wallet_audit_logs').delete().eq('user_id', userId);

      // 4. Delete transactions
      await supabase.from('transactions').delete().eq('user_id', userId);

      // 5. Delete payment submissions
      await supabase.from('payment_submissions').delete().eq('user_id', userId);

      // 6. Delete user notifications
      await supabase.from('user_notifications').delete().eq('user_id', userId);

      // 7. Delete referrals (both as referrer and referred)
      await supabase.from('referrals').delete().eq('referrer_id', userId);
      await supabase.from('referrals').delete().eq('referred_id', userId);

      // 8. Delete user roles
      await supabase.from('user_roles').delete().eq('user_id', userId);

      // 9. Delete device fingerprints
      await supabase.from('device_fingerprints').delete().eq('user_id', userId);

      // 10. Delete profile
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profileError) throw profileError;

      toast.success(`User ${userToDelete.full_name || userToDelete.email} and all associated records deleted`);
      setUserToDelete(null);
      fetchData();
    } catch (error: any) {
      toast.error('Failed to delete user: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading || adminLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  const adminName = profile?.full_name || profile?.email || 'Admin';

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 pt-24 pb-16">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-display font-bold">Admin Dashboard</h1>
              </div>
              <p className="text-muted-foreground">Manage users, payments, and transactions</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={handleSyncAllBalances} 
              variant="outline" 
              disabled={syncing}
              className="border-orange-500/50 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950"
            >
              <TrendingUp className={`h-4 w-4 mr-2 ${syncing ? 'animate-pulse' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync All Balances'}
            </Button>
            <Button onClick={() => { fetchData(); fetchPendingPayments(); }} variant="outline" disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setActiveTab('payments')}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Payments</p>
                  <p className="text-3xl font-bold">{pendingPayments}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-orange-500/10 flex items-center justify-center">
                  <FileCheck className="h-6 w-6 text-orange-500" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                  <p className="text-3xl font-bold">{stats.totalUsers}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Balance</p>
                  <p className="text-3xl font-bold">₱{stats.totalBalance.toFixed(2)}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-green-500" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Tracked Devices</p>
                  <p className="text-3xl font-bold">{stats.totalDevices}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Smartphone className="h-6 w-6 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <Button 
            variant={activeTab === 'payments' ? 'default' : 'outline'}
            onClick={() => setActiveTab('payments')}
          >
            <FileCheck className="h-4 w-4 mr-2" />
            Payments
            {pendingPayments > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingPayments}</Badge>
            )}
          </Button>
          <Button 
            variant={activeTab === 'users' ? 'default' : 'outline'}
            onClick={() => setActiveTab('users')}
          >
            <Users className="h-4 w-4 mr-2" />
            Users
          </Button>
          <Button 
            variant={activeTab === 'transactions' ? 'default' : 'outline'}
            onClick={() => setActiveTab('transactions')}
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Transactions
          </Button>
          <Button 
            variant={activeTab === 'devices' ? 'default' : 'outline'}
            onClick={() => setActiveTab('devices')}
          >
            <Smartphone className="h-4 w-4 mr-2" />
            Devices
          </Button>
          <Button 
            variant={activeTab === 'audit' ? 'default' : 'outline'}
            onClick={() => setActiveTab('audit')}
          >
            <History className="h-4 w-4 mr-2" />
            Audit Logs
          </Button>
          <Button 
            variant={activeTab === 'fingerprints' ? 'default' : 'outline'}
            onClick={() => setActiveTab('fingerprints')}
          >
            <Shield className="h-4 w-4 mr-2" />
            Device Fingerprints
          </Button>
        </div>

        {/* Payment Review Tab */}
        {activeTab === 'payments' && (
          <PaymentReviewTab 
            adminId={user!.id} 
            adminName={adminName}
            onPaymentProcessed={() => { fetchData(); fetchPendingPayments(); }}
          />
        )}

        {/* Audit Logs Tab */}
        {activeTab === 'audit' && (
          <WalletAuditTab />
        )}

        {/* Device Fingerprints Tab */}
        {activeTab === 'fingerprints' && (
          <DeviceFingerprintsTab />
        )}

        {/* Users, Transactions, Devices Tables */}
        {(activeTab === 'users' || activeTab === 'transactions' || activeTab === 'devices') && (
          <>
            <div className="mb-6">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>
                  {activeTab === 'users' && 'All Users'}
                  {activeTab === 'transactions' && 'Recent Transactions'}
                  {activeTab === 'devices' && 'All Tracked Devices'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activeTab === 'users' && (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Balance</TableHead>
                          <TableHead>Referral Code</TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.map((userProfile) => (
                          <TableRow key={userProfile.id}>
                            <TableCell className="font-medium">
                              {userProfile.full_name || '-'}
                            </TableCell>
                            <TableCell>{userProfile.email || '-'}</TableCell>
                            <TableCell>{userProfile.phone || '-'}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                ₱{Number(userProfile.balance).toFixed(2)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <code className="text-xs bg-muted px-2 py-1 rounded">
                                {userProfile.referral_code || '-'}
                              </code>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(userProfile.created_at), 'MMM d, yyyy')}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openBalanceModal(userProfile)}
                                >
                                  <Pencil className="h-3 w-3 mr-1" />
                                  Adjust
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setUserToDelete(userProfile)}
                                  className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                        {filteredUsers.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                              No users found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTransactions.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell>
                              <Badge variant={tx.type === 'topup' ? 'default' : 'secondary'}>
                                {tx.type}
                              </Badge>
                            </TableCell>
                            <TableCell className={Number(tx.amount) > 0 ? 'text-green-600' : 'text-red-600'}>
                              {Number(tx.amount) > 0 ? '+' : ''}₱{Number(tx.amount).toFixed(2)}
                            </TableCell>
                            <TableCell>{tx.description || '-'}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={tx.status === 'completed' ? 'default' : 'secondary'}
                                className={tx.status === 'completed' ? 'bg-green-500' : ''}
                              >
                                {tx.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(tx.created_at), 'MMM d, yyyy HH:mm')}
                            </TableCell>
                          </TableRow>
                        ))}
                        {filteredTransactions.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                              No transactions found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {activeTab === 'devices' && (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Device Name</TableHead>
                          <TableHead>Phone Number</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Added</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredDevices.map((device) => (
                          <TableRow key={device.id}>
                            <TableCell className="font-medium">{device.device_name}</TableCell>
                            <TableCell>{device.phone_number}</TableCell>
                            <TableCell>
                              <Badge variant={device.is_active ? 'default' : 'secondary'}>
                                {device.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(device.created_at), 'MMM d, yyyy')}
                            </TableCell>
                          </TableRow>
                        ))}
                        {filteredDevices.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                              No devices found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      <Footer />

      {/* Balance Adjustment Modal */}
      <Dialog open={!!balanceAdjustment} onOpenChange={() => setBalanceAdjustment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust User Balance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-muted-foreground">User</Label>
              <p className="font-medium">{balanceAdjustment?.userName}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Current Balance</Label>
              <p className="font-medium text-lg">₱{balanceAdjustment?.currentBalance.toFixed(2)}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adjustmentType">Adjustment Type</Label>
              <Select value={adjustmentType} onValueChange={(v) => setAdjustmentType(v as 'add' | 'subtract' | 'set')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">Add to Balance</SelectItem>
                  <SelectItem value="subtract">Subtract from Balance</SelectItem>
                  <SelectItem value="set">Set Balance To</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (₱)</Label>
              <Input
                id="amount"
                type="number"
                min="0"
                max="1000"
                step="0.01"
                placeholder="0.00"
                value={adjustmentAmount}
                onChange={(e) => setAdjustmentAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Maximum balance: ₱1,000.00</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Adjustment *</Label>
              <Textarea
                id="reason"
                placeholder="Enter reason for this adjustment..."
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">This will be logged for audit purposes</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBalanceAdjustment(null)}>
              Cancel
            </Button>
            <Button onClick={handleAdjustBalance} disabled={adjusting}>
              {adjusting ? 'Adjusting...' : 'Adjust Balance'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation */}
      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User Permanently</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{userToDelete?.full_name || userToDelete?.email}</strong>? 
              This will permanently remove all their data including:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Profile and account</li>
                <li>All transactions</li>
                <li>All tracked devices and location history</li>
                <li>All payment submissions</li>
                <li>All notifications</li>
                <li>All referral records</li>
                <li>All audit logs</li>
              </ul>
              <p className="mt-3 text-destructive font-medium">This action cannot be undone.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
