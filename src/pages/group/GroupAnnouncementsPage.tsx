import React, { useEffect, useState } from 'react';
import { Megaphone, Plus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { useGroup } from '@/hooks/useGroup';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupAnnouncementsPage() {
  const { fetchGroupAnnouncements, createGroupAnnouncement, subsidiaries, fetchSubsidiaries } = useGroup();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', type: 'general', is_pinned: false, expires_at: '', target_orgs: [] as string[] });

  useEffect(() => {
    const load = async () => {
      await fetchSubsidiaries();
      setAnnouncements(await fetchGroupAnnouncements());
      setLoading(false);
    };
    load();
  }, [fetchGroupAnnouncements, fetchSubsidiaries]);

  const handleCreate = async () => {
    if (!form.title || !form.body) return toast.error('Title and body are required');
    const { error } = await createGroupAnnouncement({
      title: form.title,
      body: form.body,
      type: form.type,
      is_pinned: form.is_pinned,
      target_orgs: form.target_orgs.length > 0 ? form.target_orgs : undefined,
      expires_at: form.expires_at || undefined,
    });
    if (error) toast.error('Failed to create');
    else {
      toast.success('Announcement published!');
      setShowCreate(false);
      setForm({ title: '', body: '', type: 'general', is_pinned: false, expires_at: '', target_orgs: [] });
      setAnnouncements(await fetchGroupAnnouncements());
    }
  };

  const toggleOrg = (orgId: string) => {
    setForm((f) => ({
      ...f,
      target_orgs: f.target_orgs.includes(orgId) ? f.target_orgs.filter((id) => id !== orgId) : [...f.target_orgs, orgId],
    }));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Group Announcements</h1>
          <p className="text-sm text-muted-foreground">Push announcements to all or selected companies</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Announcement
        </Button>
      </div>

      <div className="space-y-4">
        {announcements.length === 0 && (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No group announcements yet</CardContent></Card>
        )}
        {announcements.map((a: any) => (
          <Card key={a.id}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-indigo-600" />
                    <h3 className="font-semibold text-foreground">{a.title}</h3>
                    {a.is_pinned && <Badge variant="secondary">📌 Pinned</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{a.body}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="capitalize">{a.type}</Badge>
                    {a.target_orgs?.map((orgId: string) => {
                      const s = subsidiaries.find((sub) => sub.id === orgId);
                      return s ? <Badge key={orgId} variant="outline" className="text-xs">{s.subsidiary_code || s.name}</Badge> : null;
                    })}
                    <span>Published {a.published_at ? new Date(a.published_at).toLocaleDateString('en-IN') : ''}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Group Announcement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Body *</Label>
              <Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={4} />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="policy">Policy</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Send to:</Label>
              {subsidiaries.map((s) => (
                <div key={s.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={form.target_orgs.includes(s.id)}
                    onCheckedChange={() => toggleOrg(s.id)}
                  />
                  <span className="text-sm">{s.name} {s.subsidiary_code ? `[${s.subsidiary_code}]` : ''}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Checkbox checked={form.is_pinned} onCheckedChange={(c) => setForm({ ...form, is_pinned: !!c })} />
              <span className="text-sm">Pin to top</span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button onClick={handleCreate}>Publish Announcement</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
