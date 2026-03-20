import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, Users, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useGroup, Subsidiary } from '@/hooks/useGroup';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupSubsidiariesPage() {
  const navigate = useNavigate();
  const { subsidiaries, fetchSubsidiaries, createSubsidiary, selectSubsidiary, fetchGroupStats, isGroupSuperAdmin } = useGroup();
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', subsidiary_code: '', email: '', phone: '', city: '', state: '', gstin: '' });

  useEffect(() => {
    const load = async () => {
      await fetchGroupStats();
      await fetchSubsidiaries();
      setLoading(false);
    };
    load();
  }, [fetchSubsidiaries, fetchGroupStats]);

  const handleCreate = async () => {
    if (!form.name || !form.slug || !form.subsidiary_code || !form.email) {
      toast.error('Please fill all required fields');
      return;
    }
    setSaving(true);
    const { error } = await createSubsidiary(form);
    setSaving(false);
    if (error) {
      toast.error(typeof error === 'string' ? error : (error as any).message);
    } else {
      toast.success(`${form.name} created!`);
      setShowAdd(false);
      setForm({ name: '', slug: '', subsidiary_code: '', email: '', phone: '', city: '', state: '', gstin: '' });
    }
  };

  const handleSwitchToOrg = (orgId: string) => {
    selectSubsidiary(orgId);
    navigate('/dashboard');
  };

  if (loading) return <LoadingSpinner />;

  const colors = ['border-l-teal-500', 'border-l-blue-500', 'border-l-orange-500', 'border-l-purple-500', 'border-l-pink-500'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Subsidiaries ({subsidiaries.length})</h1>
          <p className="text-sm text-muted-foreground">Manage all group companies</p>
        </div>
        {isGroupSuperAdmin && (
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add New Subsidiary
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {subsidiaries.map((s, i) => (
          <Card key={s.id} className={`border-l-4 ${colors[i % colors.length]}`}>
            <CardContent className="p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {s.subsidiary_code && (
                    <Badge variant="outline" className="text-xs font-bold">{s.subsidiary_code}</Badge>
                  )}
                  <span className="font-semibold text-foreground">{s.name}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {(s as any).city || ''} · {s.status}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <p className="text-lg font-bold text-foreground">{s.active_employees ?? '—'}</p>
                  <p className="text-xs text-muted-foreground">Employees</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-foreground">{s.present_today ?? '—'}</p>
                  <p className="text-xs text-muted-foreground">Present</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/group/subsidiaries/${s.id}`)}>
                  Details <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
                <Button variant="ghost" size="sm" className="flex-1" onClick={() => handleSwitchToOrg(s.id)}>
                  Switch to org
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Subsidiary Modal */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Subsidiary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Company Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} />
              </div>
              <div className="space-y-1.5">
                <Label>Slug *</Label>
                <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Subsidiary Code *</Label>
                <Input value={form.subsidiary_code} maxLength={6} onChange={(e) => setForm({ ...form, subsidiary_code: e.target.value.toUpperCase() })} placeholder="e.g. INS" />
              </div>
              <div className="space-y-1.5">
                <Label>Work Email *</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>State</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>GSTIN</Label>
              <Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating...' : 'Create Subsidiary'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
