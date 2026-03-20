import React, { useEffect, useState } from 'react';
import { Plus, Search, LayoutGrid, List, Laptop, Smartphone, CreditCard, Car, Package } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Eye, UserPlus, Pencil, Trash2, Undo2 } from 'lucide-react';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import AddEditAssetModal from './AddEditAssetModal';
import AssignAssetModal from './AssignAssetModal';
import ReturnAssetModal from './ReturnAssetModal';
import AssetDetailDrawer from './AssetDetailDrawer';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { toast } from 'sonner';
import type { Asset } from '@/types';

interface Props {
  assetsHook: ReturnType<typeof import('@/hooks/useAssets').useAssets>;
}

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  assigned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  under_repair: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  retired: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
};

const CONDITION_COLORS: Record<string, string> = {
  new: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  good: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  fair: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  damaged: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  retired: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  Laptop: Laptop,
  'Mobile Phone': Smartphone,
  'SIM Card': CreditCard,
  'Access Card': CreditCard,
  Vehicle: Car,
};

const AssetInventoryTab: React.FC<Props> = ({ assetsHook }) => {
  const { assets, assetTypes, loading, fetchAssets, fetchAssetStats, deleteAsset } = assetsHook;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [stats, setStats] = useState<any>(null);
  const [addEditOpen, setAddEditOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | undefined>();
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningAsset, setAssigningAsset] = useState<Asset | undefined>();
  const [returnOpen, setReturnOpen] = useState(false);
  const [returningAsset, setReturningAsset] = useState<Asset | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | undefined>();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAsset, setDeletingAsset] = useState<Asset | undefined>();

  useEffect(() => {
    fetchAssetStats().then(setStats);
  }, []);

  const handleSearch = () => {
    fetchAssets({
      search: search || undefined,
      status: statusFilter !== 'all' ? statusFilter as Asset['status'] : undefined,
      assetTypeId: typeFilter !== 'all' ? typeFilter : undefined,
    });
  };

  useEffect(() => {
    handleSearch();
  }, [statusFilter, typeFilter]);

  const handleDelete = async () => {
    if (!deletingAsset) return;
    const { error } = await deleteAsset(deletingAsset.id);
    if (error) {
      toast.error((error as any).message || 'Failed to delete asset');
    } else {
      toast.success('Asset deleted');
      fetchAssetStats().then(setStats);
    }
    setDeleteConfirmOpen(false);
    setDeletingAsset(undefined);
  };

  const refetch = () => {
    handleSearch();
    fetchAssetStats().then(setStats);
  };

  const getAssignedEmployee = (asset: any) => {
    const assignments = asset.current_assignment;
    if (Array.isArray(assignments) && assignments.length > 0) {
      const a = assignments[0];
      const emp = a.employee;
      if (emp) return `${emp.first_name} ${emp.last_name}`;
    }
    return null;
  };

  const getAssignment = (asset: any) => {
    const assignments = asset.current_assignment;
    if (Array.isArray(assignments) && assignments.length > 0) return assignments[0];
    return null;
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const TypeIcon = (name: string) => TYPE_ICONS[name] || Package;

  return (
    <div className="space-y-4">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { label: 'Total Assets', value: stats.total, color: 'text-foreground' },
            { label: 'Available', value: stats.available, color: 'text-emerald-600' },
            { label: 'Assigned', value: stats.assigned, color: 'text-blue-600' },
            { label: 'Under Repair', value: stats.under_repair, color: 'text-amber-600' },
            { label: 'Total Value', value: formatCurrency(stats.total_value), color: 'text-primary' },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search assets..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Asset Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {assetTypes.map((t) => (
              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
            <SelectItem value="under_repair">Under Repair</SelectItem>
            <SelectItem value="retired">Retired</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex rounded-lg border border-border">
          <button
            onClick={() => setViewMode('table')}
            className={`p-2 ${viewMode === 'table' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'}`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 ${viewMode === 'grid' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'}`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
        <Button onClick={() => { setEditingAsset(undefined); setAddEditOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Add Asset
        </Button>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner />
      ) : assets.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No assets found"
          description="Add your first asset to start tracking."
          actionLabel="Add Asset"
          onAction={() => { setEditingAsset(undefined); setAddEditOpen(true); }}
        />
      ) : viewMode === 'table' ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Brand / Model</TableHead>
                <TableHead>Serial No</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assets.map((asset: any) => {
                const Icon = TypeIcon((asset.asset_type as any)?.name || '');
                const assignedTo = getAssignedEmployee(asset);
                return (
                  <TableRow
                    key={asset.id}
                    className="cursor-pointer"
                    onClick={() => { setSelectedAsset(asset); setDrawerOpen(true); }}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        {asset.asset_code}
                      </div>
                    </TableCell>
                    <TableCell>{(asset.asset_type as any)?.name || '—'}</TableCell>
                    <TableCell>{[asset.brand, asset.model].filter(Boolean).join(' ') || '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{asset.serial_number || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={CONDITION_COLORS[asset.condition] || ''}>
                        {asset.condition}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={STATUS_COLORS[asset.status] || ''}>
                        {asset.status?.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>{assignedTo || '—'}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setSelectedAsset(asset); setDrawerOpen(true); }}>
                            <Eye className="mr-2 h-4 w-4" /> View
                          </DropdownMenuItem>
                          {asset.status === 'available' && (
                            <DropdownMenuItem onClick={() => { setAssigningAsset(asset); setAssignOpen(true); }}>
                              <UserPlus className="mr-2 h-4 w-4" /> Assign
                            </DropdownMenuItem>
                          )}
                          {asset.status === 'assigned' && (
                            <DropdownMenuItem onClick={() => { setReturningAsset(asset); setReturnOpen(true); }}>
                              <Undo2 className="mr-2 h-4 w-4" /> Return
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => { setEditingAsset(asset); setAddEditOpen(true); }}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => { setDeletingAsset(asset); setDeleteConfirmOpen(true); }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset: any) => {
            const Icon = TypeIcon((asset.asset_type as any)?.name || '');
            const assignedTo = getAssignedEmployee(asset);
            return (
              <Card
                key={asset.id}
                className="cursor-pointer transition-shadow hover:shadow-md"
                onClick={() => { setSelectedAsset(asset); setDrawerOpen(true); }}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{asset.asset_code}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {[asset.brand, asset.model].filter(Boolean).join(' ') || (asset.asset_type as any)?.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className={CONDITION_COLORS[asset.condition] || ''}>
                      {asset.condition}
                    </Badge>
                    <Badge variant="secondary" className={STATUS_COLORS[asset.status] || ''}>
                      {asset.status?.replace('_', ' ')}
                    </Badge>
                  </div>
                  {assignedTo && (
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">
                          {assignedTo.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground">{assignedTo}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <AddEditAssetModal
        open={addEditOpen}
        onClose={() => { setAddEditOpen(false); setEditingAsset(undefined); }}
        asset={editingAsset}
        assetTypes={assetTypes}
        assetsHook={assetsHook}
        onSaved={refetch}
      />
      <AssignAssetModal
        open={assignOpen}
        onClose={() => { setAssignOpen(false); setAssigningAsset(undefined); }}
        asset={assigningAsset}
        onAssigned={refetch}
        assetsHook={assetsHook}
      />
      <ReturnAssetModal
        open={returnOpen}
        onClose={() => { setReturnOpen(false); setReturningAsset(undefined); }}
        asset={returningAsset}
        onReturned={refetch}
        assetsHook={assetsHook}
      />
      <AssetDetailDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedAsset(undefined); }}
        asset={selectedAsset}
        assetsHook={assetsHook}
        onAssign={(a) => { setAssigningAsset(a); setAssignOpen(true); }}
        onReturn={(a) => { setReturningAsset(a); setReturnOpen(true); }}
      />
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Asset"
        description={`Are you sure you want to delete ${deletingAsset?.asset_code}? This action cannot be undone.`}
        onConfirm={handleDelete}
        destructive
      />
    </div>
  );
};

export default AssetInventoryTab;
