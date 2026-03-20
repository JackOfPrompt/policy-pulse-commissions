import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { Asset } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  asset?: Asset;
  onReturned: () => void;
  assetsHook: any;
}

const ReturnAssetModal: React.FC<Props> = ({ open, onClose, asset, onReturned, assetsHook }) => {
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCondition('good');
    setNotes('');
  }, [open]);

  const getAssignment = (a: any) => {
    const assignments = a?.current_assignment;
    if (Array.isArray(assignments) && assignments.length > 0) return assignments[0];
    return null;
  };

  const handleReturn = async () => {
    if (!asset) return;
    const assignment = getAssignment(asset);
    if (!assignment) {
      toast.error('No active assignment found');
      return;
    }
    setSaving(true);
    const { error } = await assetsHook.returnAsset(
      assignment.id, asset.id, condition, notes || undefined
    );
    setSaving(false);
    if (error) {
      toast.error((error as any).message);
    } else {
      toast.success('Asset returned successfully');
      if (condition === 'damaged') {
        toast.info('Asset marked as Under Repair due to damage');
      }
      onReturned();
      onClose();
    }
  };

  const assignment = asset ? getAssignment(asset) : null;
  const emp = assignment?.employee;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Return Asset</DialogTitle>
        </DialogHeader>
        {asset && (
          <div className="rounded-lg border border-border bg-muted/50 p-3 mb-2 space-y-1">
            <p className="font-semibold text-sm">{asset.asset_code}</p>
            <p className="text-xs text-muted-foreground">
              {[asset.brand, asset.model].filter(Boolean).join(' ')}
            </p>
            {emp && (
              <p className="text-xs text-muted-foreground">
                Currently with: {emp.first_name} {emp.last_name}
              </p>
            )}
            {assignment && (
              <p className="text-xs text-muted-foreground">
                Assigned on: {assignment.assigned_on} · Condition: {assignment.condition_at_assign || 'N/A'}
              </p>
            )}
          </div>
        )}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Condition at Return *</Label>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="damaged">Damaged</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="e.g. Returned with cracked screen" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleReturn} disabled={saving}>
              {saving ? 'Returning...' : 'Return Asset'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReturnAssetModal;
