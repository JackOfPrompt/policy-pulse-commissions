import React, { useEffect, useState } from 'react';
import { Loader2, Copy, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface OrgUserRow {
  id: string;
  user_id: string;
  role: string;
  is_active: boolean;
  employee?: { first_name: string; last_name: string; email: string; department?: { name: string } | null } | null;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  hr_admin: 'HR Admin',
  manager: 'Manager',
  employee: 'Employee',
};

const ROLE_VARIANTS: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  super_admin: 'default',
  hr_admin: 'secondary',
  manager: 'outline',
  employee: 'outline',
};

const UsersRolesTab: React.FC = () => {
  const { org, orgUser: myOrgUser } = useAuth();
  const [users, setUsers] = useState<OrgUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('employee');
  const [inviting, setInviting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);

  const fetchUsers = async () => {
    if (!org) return;
    const { data } = await supabase
      .from('org_users')
      .select('id, user_id, role, is_active, employee:employees(first_name, last_name, email, department:departments(name))')
      .eq('org_id', org.id)
      .order('role');
    setUsers((data as any) || []);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [org]);

  const handleRoleChange = async (orgUserId: string, newRole: string) => {
    if (!org) return;
    if (orgUserId === myOrgUser?.id) {
      toast.error('You cannot change your own role');
      return;
    }
    const { error } = await supabase
      .from('org_users')
      .update({ role: newRole })
      .eq('id', orgUserId)
      .eq('org_id', org.id);
    if (error) toast.error(error.message);
    else { toast.success('Role updated'); await fetchUsers(); }
  };

  const handleDeactivate = async () => {
    if (!deactivateId || !org) return;
    const { error } = await supabase
      .from('org_users')
      .update({ is_active: false })
      .eq('id', deactivateId)
      .eq('org_id', org.id);
    if (error) toast.error(error.message);
    else { toast.success('User deactivated'); await fetchUsers(); }
    setDeactivateId(null);
  };

  const handleInvite = async () => {
    if (!org || !inviteEmail) return;
    setInviting(true);
    const pw = Math.random().toString(36).slice(-8) + 'A1!';
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: inviteEmail,
      password: pw,
      options: { data: { invited_by: org.name } },
    });
    if (authError) {
      toast.error(authError.message);
      setInviting(false);
      return;
    }
    if (authData.user) {
      await supabase.from('org_users').insert({
        org_id: org.id,
        user_id: authData.user.id,
        role: inviteRole,
        is_active: true,
      });
    }
    setTempPassword(pw);
    toast.success(`Invite sent to ${inviteEmail}`);
    setInviteEmail('');
    setInviting(false);
    await fetchUsers();
  };

  const copyPassword = () => {
    if (tempPassword) {
      navigator.clipboard.writeText(tempPassword);
      toast.success('Password copied to clipboard');
    }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Organization Users</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const emp = u.employee;
                const name = emp ? `${emp.first_name} ${emp.last_name}` : '—';
                const email = emp?.email || '—';
                const dept = (emp?.department as any)?.name || '—';
                const isSelf = u.id === myOrgUser?.id;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell className="text-muted-foreground">{email}</TableCell>
                    <TableCell>
                      {isSelf ? (
                        <Badge variant={ROLE_VARIANTS[u.role] || 'outline'}>{ROLE_LABELS[u.role] || u.role}</Badge>
                      ) : (
                        <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
                          <SelectTrigger className="w-[140px] h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROLE_LABELS).map(([val, label]) => (
                              <SelectItem key={val} value={val}>{label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>{dept}</TableCell>
                    <TableCell>
                      <Badge variant={u.is_active ? 'default' : 'secondary'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {!isSelf && u.is_active && (
                        <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => setDeactivateId(u.id)}>
                          Deactivate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Invite User */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" /> Invite New User</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 flex-wrap items-end">
            <div className="space-y-1.5 flex-1 min-w-[200px]">
              <Label>Email</Label>
              <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="user@company.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ROLE_LABELS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleInvite} disabled={inviting || !inviteEmail}>
              {inviting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
              Send Invite
            </Button>
          </div>

          {tempPassword && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-2">
              <p className="text-sm font-medium text-foreground">Temporary password for invited user:</p>
              <div className="flex items-center gap-2">
                <code className="bg-muted px-3 py-1.5 rounded text-sm font-mono">{tempPassword}</code>
                <Button size="sm" variant="outline" onClick={copyPassword}>
                  <Copy className="h-4 w-4 mr-1" /> Copy
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Share this password securely. The user should change it after first login.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!deactivateId}
        onOpenChange={(open) => !open && setDeactivateId(null)}
        title="Deactivate user?"
        description="This will remove their access to the organization. They can be reactivated later."
        onConfirm={handleDeactivate}
        destructive
      />
    </div>
  );
};

export default UsersRolesTab;
