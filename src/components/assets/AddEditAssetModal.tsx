import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import type { Asset, AssetType } from '@/types';

const TYPE_PREFIX: Record<string, string> = {
  Laptop: 'LPT', 'Mobile Phone': 'MOB', 'SIM Card': 'SIM',
  'Access Card': 'ACS', Vehicle: 'VHC', Other: 'AST',
};

interface Props {
  open: boolean;
  onClose: () => void;
  asset?: Asset;
  assetTypes: AssetType[];
  assetsHook: any;
  onSaved: () => void;
}

const AddEditAssetModal: React.FC<Props> = ({ open, onClose, asset, assetTypes, assetsHook, onSaved }) => {
  const { orgId } = useOrg();
  const [assetTypeId, setAssetTypeId] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (asset) {
      setAssetTypeId(asset.asset_type_id);
      setAssetCode(asset.asset_code);
      setBrand(asset.brand || '');
      setModel(asset.model || '');
      setSerialNumber(asset.serial_number || '');
      setPurchaseDate(asset.purchase_date || '');
      setPurchasePrice(asset.purchase_price?.toString() || '');
      setWarrantyExpiry(asset.warranty_expiry || '');
      setCondition(asset.condition || 'good');
      setNotes(asset.notes || '');
    } else {
      setAssetTypeId('');
      setAssetCode('');
      setBrand('');
      setModel('');
      setSerialNumber('');
      setPurchaseDate('');
      setPurchasePrice('');
      setWarrantyExpiry('');
      setCondition('good');
      setNotes('');
    }
  }, [asset, open]);

  const generateCode = async (typeId: string) => {
    const type = assetTypes.find((t) => t.id === typeId);
    if (!type || !orgId) return;
    const prefix = TYPE_PREFIX[type.name] || 'AST';
    const { count } = await supabase
      .from('assets')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('asset_type_id', typeId);
    setAssetCode(`${prefix}-${String((count || 0) + 1).padStart(3, '0')}`);
  };

  const handleTypeChange = (val: string) => {
    setAssetTypeId(val);
    if (!asset) generateCode(val);
  };

  const handleSave = async () => {
    if (!assetTypeId || !assetCode) {
      toast.error('Please fill required fields');
      return;
    }
    setSaving(true);
    const { error } = await assetsHook.upsertAsset({
      id: asset?.id,
      asset_type_id: assetTypeId,
      asset_code: assetCode,
      brand: brand || null,
      model: model || null,
      serial_number: serialNumber || null,
      purchase_date: purchaseDate || null,
      purchase_price: purchasePrice ? parseFloat(purchasePrice) : null,
      warranty_expiry: warrantyExpiry || null,
      condition,
      status: asset?.status || 'available',
      notes: notes || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(asset ? 'Asset updated' : 'Asset created');
      onSaved();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{asset ? 'Edit Asset' : 'Add New Asset'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Asset Type *</Label>
              <Select value={assetTypeId} onValueChange={handleTypeChange}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {assetTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Asset Code *</Label>
              <Input value={assetCode} onChange={(e) => setAssetCode(e.target.value)} placeholder="e.g. LPT-001" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Dell" />
            </div>
            <div className="space-y-1.5">
              <Label>Model</Label>
              <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Latitude 5520" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Serial Number</Label>
            <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Purchase Date</Label>
              <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Purchase Price (₹)</Label>
              <Input type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Warranty Expiry</Label>
              <Input type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Condition *</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : asset ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddEditAssetModal;
