import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  defaultLWD: string;
  onApprove: (lwd: string, noticeWaived: boolean) => Promise<{ error: any }>;
}

const ApproveSeparationModal: React.FC<Props> = ({ open, onClose, defaultLWD, onApprove }) => {
  const [lwd, setLwd] = useState(defaultLWD);
  const [noticeWaived, setNoticeWaived] = useState(false);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => { setLwd(defaultLWD); }, [defaultLWD]);

  const handleApprove = async () => {
    setSaving(true);
    const { error } = await onApprove(lwd, noticeWaived);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success('Separation approved. Exit tasks created automatically.'); onClose(); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Approve Separation</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Confirm Last Working Day</Label>
            <Input type="date" value={lwd} onChange={e => setLwd(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={noticeWaived} onCheckedChange={setNoticeWaived} />
            <Label>Waive notice period</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleApprove} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ApproveSeparationModal;
