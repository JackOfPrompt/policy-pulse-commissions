import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useOrg } from '@/context/OrgContext';
import type { Announcement } from '@/types';

const TYPES = [
  { value: 'general', label: '📢 General' },
  { value: 'policy', label: '📋 Policy' },
  { value: 'event', label: '🎉 Event' },
  { value: 'urgent', label: '🚨 Urgent' },
  { value: 'birthday', label: '🎂 Birthday' },
  { value: 'work_anniversary', label: '🏆 Work Anniversary' },
];

const AUDIENCES = [
  { value: 'all', label: 'All Employees' },
  { value: 'department', label: 'Specific Department' },
  { value: 'designation', label: 'Specific Designation' },
  { value: 'individual', label: 'Individual Employee' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  editingAnnouncement?: Announcement | null;
  myEmployeeId: string;
  onSave: (announcement: Partial<Announcement>) => Promise<{ error: any }>;
}

const CreateAnnouncementModal: React.FC<Props> = ({
  open, onClose, editingAnnouncement, myEmployeeId, onSave,
}) => {
  const { org } = useOrg();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<string>('general');
  const [audience, setAudience] = useState<string>('all');
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [designations, setDesignations] = useState<{ id: string; title: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: string; first_name: string; last_name: string }[]>([]);

  useEffect(() => {
    if (!org?.id || !open) return;
    supabase.from('departments').select('id, name').eq('org_id', org.id).order('name')
      .then(({ data }) => { if (data) setDepartments(data); });
    supabase.from('designations').select('id, title').eq('org_id', org.id).order('title')
      .then(({ data }) => { if (data) setDesignations(data); });
    supabase.from('employees').select('id, first_name, last_name').eq('org_id', org.id).eq('employment_status', 'active').order('first_name')
      .then(({ data }) => { if (data) setEmployees(data); });
  }, [org?.id, open]);

  useEffect(() => {
    if (editingAnnouncement) {
      setTitle(editingAnnouncement.title);
      setBody(editingAnnouncement.body);
      setType(editingAnnouncement.type);
      setAudience(editingAnnouncement.audience);
      setDepartmentId(editingAnnouncement.department_id || '');
      setDesignationId(editingAnnouncement.designation_id || '');
      setEmployeeId(editingAnnouncement.employee_id || '');
      setIsPinned(editingAnnouncement.is_pinned);
      setExpiresAt(editingAnnouncement.expires_at?.split('T')[0] || '');
    } else {
      setTitle(''); setBody(''); setType('general'); setAudience('all');
      setDepartmentId(''); setDesignationId(''); setEmployeeId('');
      setIsPinned(false); setExpiresAt('');
    }
  }, [editingAnnouncement, open]);

  const handleSave = async () => {
    if (!title.trim() || !body.trim()) {
      toast.error('Title and body are required');
      return;
    }
    setSaving(true);
    const { error } = await onSave({
      id: editingAnnouncement?.id,
      title, body,
      type: type as Announcement['type'],
      audience: audience as Announcement['audience'],
      department_id: audience === 'department' ? departmentId : undefined,
      designation_id: audience === 'designation' ? designationId : undefined,
      employee_id: audience === 'individual' ? employeeId : undefined,
      is_pinned: isPinned,
      expires_at: expiresAt || undefined,
      published_at: editingAnnouncement?.published_at || new Date().toISOString(),
      created_by: myEmployeeId,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(editingAnnouncement ? 'Announcement updated' : 'Announcement published');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingAnnouncement ? 'Edit Announcement' : 'New Announcement'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Announcement title" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AUDIENCES.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {audience === 'department' && (
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          {audience === 'designation' && (
            <div className="space-y-1.5">
              <Label>Designation</Label>
              <Select value={designationId} onValueChange={setDesignationId}>
                <SelectTrigger><SelectValue placeholder="Select designation" /></SelectTrigger>
                <SelectContent>
                  {designations.map(d => <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          {audience === 'individual' && (
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select value={employeeId} onValueChange={setEmployeeId}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  {employees.map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Body *</Label>
            <Textarea
              value={body} onChange={e => setBody(e.target.value)}
              placeholder="Write your announcement..."
              rows={8}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <Switch checked={isPinned} onCheckedChange={setIsPinned} />
              <Label>Pin to top</Label>
            </div>
            <div className="space-y-1.5">
              <Label>Expires At <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {editingAnnouncement ? 'Update' : 'Publish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateAnnouncementModal;
