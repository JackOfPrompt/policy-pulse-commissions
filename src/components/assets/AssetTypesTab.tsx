import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import type { AssetType } from '@/types';

interface Props {
  assetsHook: any;
}

const AssetTypesTab: React.FC<Props> = ({ assetsHook }) => {
  const { orgId } = useOrg();
  const { assetTypes, fetchAssetTypes, upsertAssetType, deleteAssetType } = assetsHook;
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssetType | undefined>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<AssetType | undefined>();
  const [assetCounts, setAssetCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    fetchAssetTypes().then(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (orgId && assetTypes.length > 0) {
      supabase
        .from('assets')
        .select('asset_type_id')
        .eq('org_id', orgId)
        .then(({ data }) => {
          const counts: Record<string, number> = {};
          (data || []).forEach((a: any) => {
            counts[a.asset_type_id] = (counts[a.asset_type_id] || 0) + 1;
          });
          setAssetCounts(counts);
        });
    }
  }, [orgId, assetTypes]);

  const openAdd = () => {
    setEditing(undefined);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (t: AssetType) => {
    setEditing(t);
    setName(t.name);
    setDescription(t.description || '');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    const { error } = await upsertAssetType({ id: editing?.id, name: name.trim(), description: description.trim() || null });
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success(editing ? 'Type updated' : 'Type created'); setModalOpen(false); }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const { error } = await deleteAssetType(deleting.id);
    if (error) toast.error((error as any).message);
    else toast.success('Type deleted');
    setDeleteOpen(false);
    setDeleting(undefined);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openAdd}><Plus className="mr-2 h-4 w-4" /> Add Type</Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Assets</TableHead>
              <TableHead className="w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assetTypes.map((t: AssetType) => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.name}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{t.description || '—'}</TableCell>
                <TableCell>{assetCounts[t.id] || 0}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => { setDeleting(t); setDeleteOpen(true); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={(o) => !o && setModalOpen(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Asset Type' : 'Add Asset Type'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Monitor" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Asset Type"
        description={`Are you sure you want to delete "${deleting?.name}"?`}
        onConfirm={handleDelete}
        destructive
      />
    </>
  );
};

export default AssetTypesTab;
