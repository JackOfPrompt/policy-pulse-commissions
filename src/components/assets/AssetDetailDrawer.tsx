import React, { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { UserPlus, Undo2, Laptop, Smartphone, CreditCard, Car, Package } from 'lucide-react';
import type { Asset, AssetAssignment } from '@/types';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  assigned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  under_repair: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  retired: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
};

const CONDITION_COLORS: Record<string, string> = {
  new: 'bg-indigo-100 text-indigo-700',
  good: 'bg-green-100 text-green-700',
  fair: 'bg-amber-100 text-amber-700',
  damaged: 'bg-red-100 text-red-700',
  retired: 'bg-gray-100 text-gray-500',
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  Laptop: Laptop, 'Mobile Phone': Smartphone, 'SIM Card': CreditCard,
  'Access Card': CreditCard, Vehicle: Car,
};

interface Props {
  open: boolean;
  onClose: () => void;
  asset?: Asset;
  assetsHook: any;
  onAssign: (asset: Asset) => void;
  onReturn: (asset: Asset) => void;
}

const AssetDetailDrawer: React.FC<Props> = ({ open, onClose, asset, assetsHook, onAssign, onReturn }) => {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (open && asset) {
      assetsHook.fetchAssignments({ assetId: asset.id }).then((data: any[]) => setHistory(data));
    }
  }, [open, asset?.id]);

  if (!asset) return null;

  const typeName = (asset as any).asset_type?.name || '';
  const Icon = TYPE_ICONS[typeName] || Package;
  const formatDate = (d?: string) => d ? format(new Date(d), 'dd MMM yyyy') : '—';
  const formatCurrency = (n?: number) =>
    n ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n) : '—';

  const currentAssignment = Array.isArray((asset as any).current_assignment) && (asset as any).current_assignment.length > 0
    ? (asset as any).current_assignment[0] : null;
  const currentEmp = currentAssignment?.employee;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Icon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p>{asset.asset_code}</p>
              <p className="text-sm font-normal text-muted-foreground">
                {[asset.brand, asset.model].filter(Boolean).join(' ') || typeName}
              </p>
            </div>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="flex gap-2">
            <Badge variant="secondary" className={STATUS_COLORS[asset.status] || ''}>
              {asset.status?.replace('_', ' ')}
            </Badge>
            <Badge variant="secondary" className={CONDITION_COLORS[asset.condition] || ''}>
              {asset.condition}
            </Badge>
          </div>

          {/* Current assignment banner */}
          {currentEmp && (
            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-3">
              <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                Currently with {currentEmp.first_name} {currentEmp.last_name}
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-500">
                Since {formatDate(currentAssignment.assigned_on)}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {asset.status === 'available' && (
              <Button onClick={() => { onClose(); onAssign(asset); }} className="flex-1">
                <UserPlus className="mr-2 h-4 w-4" /> Assign
              </Button>
            )}
            {asset.status === 'assigned' && (
              <Button variant="outline" onClick={() => { onClose(); onReturn(asset); }} className="flex-1">
                <Undo2 className="mr-2 h-4 w-4" /> Return
              </Button>
            )}
          </div>

          <Separator />

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Serial No', asset.serial_number],
              ['Purchase Date', formatDate(asset.purchase_date)],
              ['Purchase Price', formatCurrency(asset.purchase_price)],
              ['Warranty Expiry', formatDate(asset.warranty_expiry)],
            ].map(([label, val]) => (
              <div key={label as string}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-medium">{val || '—'}</p>
              </div>
            ))}
          </div>
          {asset.notes && (
            <div className="text-sm">
              <p className="text-xs text-muted-foreground">Notes</p>
              <p>{asset.notes}</p>
            </div>
          )}

          <Separator />

          {/* Assignment History */}
          <div>
            <h4 className="font-semibold text-sm mb-3">Assignment History</h4>
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment history</p>
            ) : (
              <div className="space-y-3">
                {history.map((h: any) => {
                  const emp = h.employee;
                  const initials = emp
                    ? `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase()
                    : 'U';
                  return (
                    <div key={h.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          {emp ? `${emp.first_name} ${emp.last_name}` : 'Unknown'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(h.assigned_on)} → {h.returned_on ? formatDate(h.returned_on) : 'Current'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {h.condition_at_assign || '—'} → {h.condition_at_return || '—'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AssetDetailDrawer;
