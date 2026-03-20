import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  noticePeriodDays: number;
  onSubmit: (date: string, reason: string) => Promise<{ error: any }>;
}

const ResignationModal: React.FC<Props> = ({ open, onClose, noticePeriodDays, onSubmit }) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const expectedLWD = date
    ? format(addDays(new Date(date), noticePeriodDays), 'PPP')
    : '';

  const handleSubmit = async () => {
    if (!date) { toast.error('Please select a date'); return; }
    setSaving(true);
    const { error } = await onSubmit(date, reason);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success('Resignation submitted. HR will review and respond.');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Submit Resignation</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Notice Start Date *</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="rounded-lg bg-muted p-3 text-sm">
            <p className="text-muted-foreground">
              Your notice period is <span className="font-semibold text-foreground">{noticePeriodDays} days</span>.
            </p>
            {expectedLWD && (
              <p className="mt-1 text-muted-foreground">
                Expected last working day: <span className="font-semibold text-primary">{expectedLWD}</span>
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Reason <span className="text-xs text-muted-foreground">(optional but encouraged)</span></Label>
            <Textarea value={reason} onChange={e => setReason(e.target.value)} rows={4} placeholder="Share your reason for leaving..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ResignationModal;
