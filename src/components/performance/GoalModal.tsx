import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import type { Goal, PerformanceCycle, GoalStatus } from '@/types';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
  cycles: PerformanceCycle[];
  employeeId: string;
  onSave: (goal: Partial<Goal>) => Promise<{ data: any; error: any }>;
  onRefetch: () => void;
}

const GoalModal: React.FC<GoalModalProps> = ({ open, onClose, goal, cycles, employeeId, onSave, onRefetch }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cycleId, setCycleId] = useState<string>('');
  const [target, setTarget] = useState('');
  const [weightage, setWeightage] = useState(20);
  const [status, setStatus] = useState<GoalStatus>('on_track');
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (goal) {
      setTitle(goal.title);
      setDescription(goal.description || '');
      setCycleId(goal.cycle_id || '');
      setTarget(goal.target || '');
      setWeightage(goal.weightage);
      setStatus(goal.status);
      setProgress(goal.progress);
    } else {
      setTitle(''); setDescription(''); setCycleId(''); setTarget('');
      setWeightage(20); setStatus('on_track'); setProgress(0);
    }
  }, [goal, open]);

  const handleSave = async () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    const { error } = await onSave({
      id: goal?.id,
      employee_id: employeeId,
      cycle_id: cycleId || undefined,
      title, description, target,
      weightage, progress, status,
    });
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success(goal ? 'Goal updated' : 'Goal added');
      onClose();
      onRefetch();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{goal ? 'Edit Goal' : 'Add Goal'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Title *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Close 50 deals" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Cycle</Label>
              <Select value={cycleId} onValueChange={setCycleId}>
                <SelectTrigger><SelectValue placeholder="Select cycle" /></SelectTrigger>
                <SelectContent>
                  {cycles.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Weightage (%)</Label>
              <Input type="number" min={1} max={100} value={weightage} onChange={(e) => setWeightage(Number(e.target.value))} />
            </div>
          </div>
          <div>
            <Label>Target</Label>
            <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="What does 100% look like?" />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as GoalStatus)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="on_track">On Track</SelectItem>
                <SelectItem value="at_risk">At Risk</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Progress: {progress}%</Label>
            <Slider value={[progress]} onValueChange={([v]) => setProgress(v)} min={0} max={100} step={5} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default GoalModal;
