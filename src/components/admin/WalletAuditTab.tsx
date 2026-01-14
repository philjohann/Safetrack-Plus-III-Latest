import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Search, History } from 'lucide-react';

interface AuditLog {
  id: string;
  user_id: string;
  admin_name: string;
  previous_balance: number;
  new_balance: number;
  change_amount: number;
  reason: string;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

export function WalletAuditTab() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const fetchAuditLogs = async () => {
    setLoading(true);
    
    const { data: logs, error } = await supabase
      .from('wallet_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Error fetching audit logs:', error);
      setLoading(false);
      return;
    }

    if (logs && logs.length > 0) {
      const userIds = [...new Set(logs.map(l => l.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      
      const enrichedLogs = logs.map(l => ({
        ...l,
        user_email: profileMap.get(l.user_id)?.email || 'Unknown',
        user_name: profileMap.get(l.user_id)?.full_name || 'Unknown',
      }));

      setAuditLogs(enrichedLogs);
    } else {
      setAuditLogs([]);
    }
    
    setLoading(false);
  };

  const filteredLogs = auditLogs.filter(log =>
    log.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.admin_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Wallet Audit Logs
        </CardTitle>
        <div className="relative max-w-sm mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No audit logs found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Previous</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>New</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{log.user_name}</p>
                        <p className="text-xs text-muted-foreground">{log.user_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.admin_name}</Badge>
                    </TableCell>
                    <TableCell>₱{Number(log.previous_balance).toFixed(2)}</TableCell>
                    <TableCell>
                      <span className={log.change_amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {log.change_amount >= 0 ? '+' : ''}₱{Number(log.change_amount).toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold">
                      ₱{Number(log.new_balance).toFixed(2)}
                    </TableCell>
                    <TableCell className="max-w-xs truncate" title={log.reason}>
                      {log.reason}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
