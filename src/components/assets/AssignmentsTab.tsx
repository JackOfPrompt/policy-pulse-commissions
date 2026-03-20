import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Undo2 } from 'lucide-react';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import ReturnAssetModal from './ReturnAssetModal';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Props {
  assetsHook: any;
}

const AssignmentsTab: React.FC<Props> = ({ assetsHook }) => {
  const { orgId } = useOrg();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returningAsset, setReturningAsset] = useState<any>(undefined);

  const fetchActiveAssignments = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from('asset_assignments')
      .select(`
        *,
        asset:assets(asset_code, brand, model, id, status, condition, asset_type:asset_types(name)),
        employee:employees!employee_id(
          first_name, last_name, employee_code, profile_photo_url,
          department:departments(name)
        )
      `)
      .eq('org_id', orgId)
      .is('returned_on', null)
      .order('assigned_on', { ascending: false });
    setAssignments(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchActiveAssignments();
  }, [orgId]);

  const handleReturnClick = (assignment: any) => {
    // Build a mock asset object for ReturnAssetModal
    const mockAsset = {
      ...assignment.asset,
      current_assignment: [assignment],
    };
    setReturningAsset(mockAsset);
    setReturnOpen(true);
  };

  if (loading) return <LoadingSpinner />;
  if (assignments.length === 0) {
    return <EmptyState title="No active assignments" description="Assets assigned to employees will appear here." />;
  }

  return (
    <>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Assigned On</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead>Acknowledged</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.map((a) => {
              const emp = a.employee;
              const asset = a.asset;
              const initials = emp
                ? `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase()
                : 'U';
              return (
                <TableRow key={a.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{asset?.asset_code}</p>
                      <p className="text-xs text-muted-foreground">
                        {[asset?.brand, asset?.model].filter(Boolean).join(' ') || asset?.asset_type?.name}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm">{emp?.first_name} {emp?.last_name}</p>
                        <p className="text-xs text-muted-foreground">{emp?.employee_code}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {(emp?.department as any)?.name || '—'}
                  </TableCell>
                  <TableCell className="text-sm">
                    {format(new Date(a.assigned_on), 'dd MMM yyyy')}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{a.condition_at_assign || '—'}</Badge>
                  </TableCell>
                  <TableCell>
                    {a.acknowledgement_signed ? (
                      <Badge variant="secondary" className="bg-green-100 text-green-700">Signed</Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-amber-100 text-amber-700">Pending Ack</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => handleReturnClick(a)}>
                      <Undo2 className="h-4 w-4 mr-1" /> Return
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <ReturnAssetModal
        open={returnOpen}
        onClose={() => { setReturnOpen(false); setReturningAsset(undefined); }}
        asset={returningAsset}
        onReturned={() => { fetchActiveAssignments(); assetsHook.fetchAssets(); }}
        assetsHook={assetsHook}
      />
    </>
  );
};

export default AssignmentsTab;
