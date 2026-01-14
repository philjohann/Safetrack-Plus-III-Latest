import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Fingerprint, 
  Trash2, 
  RefreshCw, 
  AlertTriangle,
  Smartphone,
  Monitor,
  Globe,
  Clock,
  Network,
  Ban,
  ShieldOff
} from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface DeviceInfo {
  userAgent?: string;
  platform?: string;
  language?: string;
  screenResolution?: string;
  timezone?: string;
  colorDepth?: string;
  hardwareConcurrency?: string;
  maxTouchPoints?: string;
}

interface DeviceFingerprint {
  id: string;
  fingerprint_hash: string;
  user_id: string;
  device_info: DeviceInfo | null;
  ip_address: string | null;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

interface IpGroup {
  ip_address: string;
  count: number;
  fingerprints: DeviceFingerprint[];
  isBlocked?: boolean;
}

interface BlockedIp {
  id: string;
  ip_address: string;
  reason: string | null;
  blocked_by: string | null;
  created_at: string;
}

export function DeviceFingerprintsTab() {
  const [fingerprints, setFingerprints] = useState<DeviceFingerprint[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFingerprint, setSelectedFingerprint] = useState<DeviceFingerprint | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<DeviceFingerprint | null>(null);
  const [blockIpDialog, setBlockIpDialog] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blocking, setBlocking] = useState(false);

  useEffect(() => {
    fetchFingerprints();
  }, []);

  const fetchFingerprints = async () => {
    setLoading(true);
    try {
      // Fetch fingerprints and blocked IPs in parallel
      const [fingerprintsResult, blockedIpsResult, profilesResult] = await Promise.all([
        supabase
          .from('device_fingerprints')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('blocked_ips')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('id, email, full_name')
      ]);

      if (fingerprintsResult.error) throw fingerprintsResult.error;

      const profileMap = new Map(profilesResult.data?.map(p => [p.id, p]) || []);

      // Enrich fingerprints with user info
      const enrichedFingerprints: DeviceFingerprint[] = (fingerprintsResult.data || []).map(fp => ({
        id: fp.id,
        fingerprint_hash: fp.fingerprint_hash,
        user_id: fp.user_id,
        device_info: fp.device_info as DeviceInfo | null,
        ip_address: fp.ip_address,
        created_at: fp.created_at,
        user_email: profileMap.get(fp.user_id)?.email || 'Unknown',
        user_name: profileMap.get(fp.user_id)?.full_name || 'Unknown',
      }));

      setFingerprints(enrichedFingerprints);
      setBlockedIps(blockedIpsResult.data || []);
    } catch (error: any) {
      console.error('Error fetching fingerprints:', error);
      toast.error('Failed to load device fingerprints');
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async () => {
    if (!confirmDelete) return;
    
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('device_fingerprints')
        .delete()
        .eq('id', confirmDelete.id);

      if (error) throw error;

      toast.success('Device unblocked successfully. This device can now be used for new signups.');
      setConfirmDelete(null);
      fetchFingerprints();
    } catch (error: any) {
      console.error('Error unblocking device:', error);
      toast.error('Failed to unblock device: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleBlockIp = async () => {
    if (!blockIpDialog) return;
    
    setBlocking(true);
    try {
      const { error } = await supabase
        .from('blocked_ips')
        .insert({
          ip_address: blockIpDialog,
          reason: blockReason || 'Suspicious activity - multiple accounts',
        });

      if (error) {
        if (error.code === '23505') {
          toast.error('This IP is already blocked');
        } else {
          throw error;
        }
      } else {
        toast.success(`IP ${blockIpDialog} has been permanently blocked`);
      }
      
      setBlockIpDialog(null);
      setBlockReason('');
      fetchFingerprints();
    } catch (error: any) {
      console.error('Error blocking IP:', error);
      toast.error('Failed to block IP: ' + error.message);
    } finally {
      setBlocking(false);
    }
  };

  const handleUnblockIp = async (ip: BlockedIp) => {
    try {
      const { error } = await supabase
        .from('blocked_ips')
        .delete()
        .eq('id', ip.id);

      if (error) throw error;

      toast.success(`IP ${ip.ip_address} has been unblocked`);
      fetchFingerprints();
    } catch (error: any) {
      console.error('Error unblocking IP:', error);
      toast.error('Failed to unblock IP: ' + error.message);
    }
  };

  const filteredFingerprints = fingerprints.filter(fp =>
    fp.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fp.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fp.fingerprint_hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
    fp.ip_address?.includes(searchTerm)
  );

  // Group fingerprints by IP address
  const blockedIpSet = useMemo(() => new Set(blockedIps.map(b => b.ip_address)), [blockedIps]);
  
  const ipGroups = useMemo(() => {
    const groups: Record<string, DeviceFingerprint[]> = {};
    fingerprints.forEach(fp => {
      const ip = fp.ip_address || 'unknown';
      if (!groups[ip]) groups[ip] = [];
      groups[ip].push(fp);
    });
    
    return Object.entries(groups)
      .map(([ip, fps]): IpGroup => ({
        ip_address: ip,
        count: fps.length,
        fingerprints: fps,
        isBlocked: blockedIpSet.has(ip),
      }))
      .sort((a, b) => {
        // Blocked IPs first, then by count
        if (a.isBlocked && !b.isBlocked) return -1;
        if (!a.isBlocked && b.isBlocked) return 1;
        return b.count - a.count;
      });
  }, [fingerprints, blockedIpSet]);

  // IPs with suspicious activity (3+ signups)
  const suspiciousIps = ipGroups.filter(g => g.count >= 3 && !g.isBlocked);

  const getDeviceType = (deviceInfo: DeviceFingerprint['device_info']) => {
    if (!deviceInfo?.userAgent) return 'unknown';
    const ua = deviceInfo.userAgent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return 'mobile';
    }
    return 'desktop';
  };

  const getDevicePlatform = (deviceInfo: DeviceFingerprint['device_info']) => {
    if (!deviceInfo?.platform) return 'Unknown';
    return deviceInfo.platform;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5" />
              Device Fingerprints & IP Tracking
            </CardTitle>
            <CardDescription>
              Manage registered devices and monitor IP addresses to prevent referral abuse.
            </CardDescription>
          </div>
          <Button onClick={fetchFingerprints} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Total Devices</p>
            <p className="text-2xl font-bold">{fingerprints.length}</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Unique IPs</p>
            <p className="text-2xl font-bold">{ipGroups.length}</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Mobile Devices</p>
            <p className="text-2xl font-bold">
              {fingerprints.filter(fp => getDeviceType(fp.device_info) === 'mobile').length}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-sm text-destructive">Suspicious IPs</p>
            <p className="text-2xl font-bold text-destructive">{suspiciousIps.length}</p>
          </div>
          <div className="p-4 rounded-lg bg-destructive/20 border border-destructive/40">
            <p className="text-sm text-destructive font-medium">Blocked IPs</p>
            <p className="text-2xl font-bold text-destructive">{blockedIps.length}</p>
          </div>
        </div>

        <Tabs defaultValue="devices" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="devices" className="gap-2">
              <Smartphone className="h-4 w-4" />
              Devices
            </TabsTrigger>
            <TabsTrigger value="ips" className="gap-2">
              <Network className="h-4 w-4" />
              IP Addresses
              {suspiciousIps.length > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                  {suspiciousIps.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="devices">
            {/* Search */}
            <div className="mb-4">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email, name, or IP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredFingerprints.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Fingerprint className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No device fingerprints found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFingerprints.map((fp) => (
                  <TableRow key={fp.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getDeviceType(fp.device_info) === 'mobile' ? (
                          <Smartphone className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Monitor className="h-4 w-4 text-muted-foreground" />
                        )}
                        <div>
                          <p className="font-medium text-sm">
                            {getDevicePlatform(fp.device_info)}
                          </p>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="text-xs text-muted-foreground font-mono cursor-help">
                                  {fp.fingerprint_hash.substring(0, 16)}...
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-mono text-xs">{fp.fingerprint_hash}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{fp.user_name}</p>
                        <p className="text-xs text-muted-foreground">{fp.user_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Globe className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">{fp.ip_address || 'Unknown'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">
                          {format(new Date(fp.created_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedFingerprint(fp)}
                        >
                          Details
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setConfirmDelete(fp)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
          </TabsContent>

          <TabsContent value="ips">
            {/* IP Address Groups */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : ipGroups.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Network className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No IP addresses recorded</p>
              </div>
            ) : (
              <div className="space-y-3">
                {ipGroups.map((group) => {
                  const blockedEntry = blockedIps.find(b => b.ip_address === group.ip_address);
                  return (
                  <div 
                    key={group.ip_address} 
                    className={`p-4 rounded-lg border ${
                      group.isBlocked
                        ? 'bg-destructive/20 border-destructive/50'
                        : group.count >= 3 
                          ? 'bg-destructive/5 border-destructive/30' 
                          : 'bg-muted/30 border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Globe className={`h-5 w-5 ${group.isBlocked || group.count >= 3 ? 'text-destructive' : 'text-muted-foreground'}`} />
                        <div>
                          <p className="font-mono font-medium">{group.ip_address}</p>
                          <p className="text-sm text-muted-foreground">
                            {group.count} account{group.count !== 1 ? 's' : ''} registered
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {group.isBlocked ? (
                          <>
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Blocked
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => blockedEntry && handleUnblockIp(blockedEntry)}
                            >
                              Unblock
                            </Button>
                          </>
                        ) : (
                          <>
                            {group.count >= 3 && (
                              <Badge variant="secondary" className="gap-1 bg-destructive/10 text-destructive border-destructive/20">
                                <AlertTriangle className="h-3 w-3" />
                                Suspicious
                              </Badge>
                            )}
                            {group.ip_address !== 'unknown' && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => setBlockIpDialog(group.ip_address)}
                              >
                                Block IP
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {blockedEntry?.reason && (
                      <div className="mb-3 p-2 rounded bg-destructive/10 text-sm text-destructive">
                        Reason: {blockedEntry.reason}
                      </div>
                    )}
                    <div className="grid gap-2">
                      {group.fingerprints.map((fp) => (
                        <div 
                          key={fp.id} 
                          className="flex items-center justify-between p-2 rounded bg-background/50"
                        >
                          <div className="flex items-center gap-3">
                            {getDeviceType(fp.device_info) === 'mobile' ? (
                              <Smartphone className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Monitor className="h-4 w-4 text-muted-foreground" />
                            )}
                            <div>
                              <p className="text-sm font-medium">{fp.user_name}</p>
                              <p className="text-xs text-muted-foreground">{fp.user_email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(fp.created_at), 'MMM d, yyyy')}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedFingerprint(fp)}
                            >
                              Details
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setConfirmDelete(fp)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Details Modal */}
      <Dialog open={!!selectedFingerprint} onOpenChange={() => setSelectedFingerprint(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5" />
              Device Details
            </DialogTitle>
          </DialogHeader>
          {selectedFingerprint && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">User</p>
                  <p className="font-medium">{selectedFingerprint.user_name}</p>
                  <p className="text-sm">{selectedFingerprint.user_email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Registered</p>
                  <p className="font-medium">
                    {format(new Date(selectedFingerprint.created_at), 'PPpp')}
                  </p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground mb-2">Fingerprint Hash</p>
                <code className="block p-2 bg-muted rounded text-xs break-all">
                  {selectedFingerprint.fingerprint_hash}
                </code>
              </div>

              {selectedFingerprint.device_info && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Device Information</p>
                  <div className="p-3 bg-muted rounded space-y-2 text-sm">
                    {selectedFingerprint.device_info.platform && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Platform</span>
                        <span>{selectedFingerprint.device_info.platform}</span>
                      </div>
                    )}
                    {selectedFingerprint.device_info.screenResolution && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Screen</span>
                        <span>{selectedFingerprint.device_info.screenResolution}</span>
                      </div>
                    )}
                    {selectedFingerprint.device_info.timezone && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Timezone</span>
                        <span>{selectedFingerprint.device_info.timezone}</span>
                      </div>
                    )}
                    {selectedFingerprint.device_info.language && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Language</span>
                        <span>{selectedFingerprint.device_info.language}</span>
                      </div>
                    )}
                    {selectedFingerprint.device_info.hardwareConcurrency && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">CPU Cores</span>
                        <span>{selectedFingerprint.device_info.hardwareConcurrency}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedFingerprint.ip_address && (
                <div>
                  <p className="text-sm text-muted-foreground">IP Address</p>
                  <p className="font-mono">{selectedFingerprint.ip_address}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedFingerprint(null)}>
              Close
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                setConfirmDelete(selectedFingerprint);
                setSelectedFingerprint(null);
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Unblock Device
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Modal */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirm Device Unblock
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to unblock this device? This will allow this device to be used for new account signups.
            </DialogDescription>
          </DialogHeader>
          {confirmDelete && (
            <div className="p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">User:</span>
                  <span className="ml-2 font-medium">{confirmDelete.user_name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>
                  <span className="ml-2">{confirmDelete.user_email}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleUnblock} disabled={deleting}>
              {deleting ? 'Unblocking...' : 'Unblock Device'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Block IP Dialog */}
      <Dialog open={!!blockIpDialog} onOpenChange={() => { setBlockIpDialog(null); setBlockReason(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="h-5 w-5" />
              Block IP Address
            </DialogTitle>
            <DialogDescription>
              Permanently block this IP address from creating new accounts. Existing accounts will not be affected.
            </DialogDescription>
          </DialogHeader>
          {blockIpDialog && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">IP Address</p>
                <p className="font-mono font-medium">{blockIpDialog}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="blockReason">Reason (optional)</Label>
                <Textarea
                  id="blockReason"
                  placeholder="Enter reason for blocking..."
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBlockIpDialog(null); setBlockReason(''); }} disabled={blocking}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBlockIp} disabled={blocking}>
              {blocking ? 'Blocking...' : 'Block IP'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
