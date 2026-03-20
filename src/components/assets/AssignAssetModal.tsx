import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import { useAuth } from '@/context/AuthContext';
import type { Asset } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  asset?: Asset;
  onAssigned: () => void;
  assetsHook: any;
}

const AssignAssetModal: React.FC<Props> = ({ open, onClose, asset, onAssigned, assetsHook }) => {
  const { orgId } = useOrg();
  const { orgUser } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && orgId) {
      supabase
        .from('employees')
        .select('id, first_name, last_name, employee_code')
        .eq('org_id', orgId)
        .eq('employment_status', 'active')
        .order('first_name')
        .then(({ data }) => setEmployees(data || []));
    }
    setEmployeeId('');
    setCondition('good');
    setNotes('');
  }, [open, orgId]);

  const selectedEmployee = employees.find((e) => e.id === employeeId);

  const handleAssign = async () => {
    if (!asset || !employeeId || !orgUser?.employee_id) return;
    setSaving(true);
    const { error } = await assetsHook.assignAsset(
      asset.id, employeeId, orgUser.employee_id, condition, notes || undefined
    );
    setSaving(false);
    if (error) {
      toast.error((error as any).message);
    } else {
      const empName = selectedEmployee
        ? `${selectedEmployee.first_name} ${selectedEmployee.last_name}`
        : 'employee';
      toast.success(`${asset.asset_code} assigned to ${empName}`);
      onAssigned();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Asset</DialogTitle>
        </DialogHeader>
        {asset && (
          <div className="rounded-lg border border-border bg-muted/50 p-3 mb-2">
            <p className="font-semibold text-sm">{asset.asset_code}</p>
            <p className="text-xs text-muted-foreground">
              {[asset.brand, asset.model].filter(Boolean).join(' ') || (asset as any).asset_type?.name}
            </p>
          </div>
        )}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Employee *</Label>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.first_name} {e.last_name} ({e.employee_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Condition at Assignment *</Label>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleAssign} disabled={saving || !employeeId}>
              {saving ? 'Assigning...' : 'Assign'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssignAssetModal;
