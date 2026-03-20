import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import type { Asset, AssetType, AssetAssignment } from '@/types';

export function useAssets() {
  const { org } = useOrg();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetTypes, setAssetTypes] = useState<AssetType[]>([]);
  const [assignments, setAssignments] = useState<AssetAssignment[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Asset Types ────────────────────────────────────────────
  const fetchAssetTypes = useCallback(async () => {
    const { data } = await supabase
      .from('asset_types')
      .select('*')
      .eq('org_id', org!.id)
      .order('name');
    setAssetTypes((data || []) as AssetType[]);
    return (data || []) as AssetType[];
  }, [org]);

  const upsertAssetType = useCallback(async (assetType: Partial<AssetType>) => {
    const { data, error } = await supabase
      .from('asset_types')
      .upsert({ org_id: org!.id, ...assetType } as any)
      .select()
      .single();
    if (!error) await fetchAssetTypes();
    return { data, error };
  }, [org, fetchAssetTypes]);

  const deleteAssetType = useCallback(async (typeId: string) => {
    const { count } = await supabase
      .from('assets')
      .select('*', { count: 'exact', head: true })
      .eq('asset_type_id', typeId)
      .eq('org_id', org!.id);

    if (count && count > 0) {
      return { error: { message: `Cannot delete — ${count} assets exist under this type` } };
    }
    const { error } = await supabase
      .from('asset_types')
      .delete()
      .eq('id', typeId)
      .eq('org_id', org!.id);
    if (!error) await fetchAssetTypes();
    return { error };
  }, [org, fetchAssetTypes]);

  // ── Assets ─────────────────────────────────────────────────
  const fetchAssets = useCallback(async (filters?: {
    status?: Asset['status'];
    assetTypeId?: string;
    search?: string;
  }) => {
    setLoading(true);
    let query = supabase
      .from('assets')
      .select(`
        *,
        asset_type:asset_types(name),
        current_assignment:asset_assignments(
          id, employee_id, assigned_on,
          employee:employees!employee_id(
            first_name, last_name, employee_code, profile_photo_url
          )
        )
      `)
      .eq('org_id', org!.id)
      .is('asset_assignments.returned_on', null)
      .order('created_at', { ascending: false });

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.assetTypeId) query = query.eq('asset_type_id', filters.assetTypeId);
    if (filters?.search) {
      query = query.or(
        `asset_code.ilike.%${filters.search}%,brand.ilike.%${filters.search}%,model.ilike.%${filters.search}%,serial_number.ilike.%${filters.search}%`
      );
    }

    const { data, error } = await query;
    setAssets((data || []) as unknown as Asset[]);
    setLoading(false);
    return (data || []) as unknown as Asset[];
  }, [org]);

  const upsertAsset = useCallback(async (asset: Partial<Asset>) => {
    const { data, error } = await supabase
      .from('assets')
      .upsert({ org_id: org!.id, ...asset } as any)
      .select('*, asset_type:asset_types(name)')
      .single();
    if (!error) {
      const typedData = data as unknown as Asset;
      setAssets(prev => {
        const idx = prev.findIndex(a => a.id === typedData.id);
        return idx >= 0
          ? prev.map(a => a.id === typedData.id ? typedData : a)
          : [typedData, ...prev];
      });
    }
    return { data, error };
  }, [org]);

  const deleteAsset = useCallback(async (assetId: string) => {
    const { count } = await supabase
      .from('asset_assignments')
      .select('*', { count: 'exact', head: true })
      .eq('asset_id', assetId)
      .is('returned_on', null);

    if (count && count > 0) {
      return { error: { message: 'Cannot delete an assigned asset. Return it first.' } };
    }
    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('id', assetId)
      .eq('org_id', org!.id);
    if (!error) setAssets(prev => prev.filter(a => a.id !== assetId));
    return { error };
  }, [org]);

  // ── Assignments ────────────────────────────────────────────
  const fetchAssignments = useCallback(async (filters?: {
    employeeId?: string;
    assetId?: string;
    activeOnly?: boolean;
  }) => {
    let query = supabase
      .from('asset_assignments')
      .select(`
        *,
        asset:assets(*, asset_type:asset_types(name)),
        employee:employees!employee_id(
          id, first_name, last_name, employee_code, profile_photo_url
        ),
        assigned_by_employee:employees!assigned_by(first_name, last_name)
      `)
      .eq('org_id', org!.id)
      .order('assigned_on', { ascending: false });

    if (filters?.employeeId) query = query.eq('employee_id', filters.employeeId);
    if (filters?.assetId) query = query.eq('asset_id', filters.assetId);
    if (filters?.activeOnly) query = query.is('returned_on', null);

    const { data, error } = await query;
    setAssignments((data || []) as unknown as AssetAssignment[]);
    return (data || []) as unknown as AssetAssignment[];
  }, [org]);

  const assignAsset = useCallback(async (
    assetId: string,
    employeeId: string,
    assignedById: string,
    conditionAtAssign: string,
    notes?: string
  ) => {
    const { data: asset } = await supabase
      .from('assets')
      .select('status')
      .eq('id', assetId)
      .single();

    if (asset?.status !== 'available') {
      return { error: { message: 'Asset is not available for assignment' } };
    }

    const { data, error } = await supabase
      .from('asset_assignments')
      .insert({
        org_id: org!.id,
        asset_id: assetId,
        employee_id: employeeId,
        assigned_by: assignedById,
        assigned_on: new Date().toISOString().split('T')[0],
        condition_at_assign: conditionAtAssign,
        acknowledgement_signed: false,
        notes,
      })
      .select()
      .single();

    if (!error) {
      await supabase
        .from('assets')
        .update({ status: 'assigned' })
        .eq('id', assetId);
    }
    return { data, error };
  }, [org]);

  const returnAsset = useCallback(async (
    assignmentId: string,
    assetId: string,
    conditionAtReturn: string,
    notes?: string
  ) => {
    const { data, error } = await supabase
      .from('asset_assignments')
      .update({
        returned_on: new Date().toISOString().split('T')[0],
        condition_at_return: conditionAtReturn,
        notes,
      })
      .eq('id', assignmentId)
      .eq('org_id', org!.id)
      .select()
      .single();

    if (!error) {
      const newStatus = conditionAtReturn === 'damaged' ? 'under_repair' : 'available';
      await supabase
        .from('assets')
        .update({ status: newStatus, condition: conditionAtReturn as Asset['condition'] })
        .eq('id', assetId);
    }
    return { data, error };
  }, [org]);

  const signAcknowledgement = useCallback(async (assignmentId: string) => {
    const { data, error } = await supabase
      .from('asset_assignments')
      .update({ acknowledgement_signed: true })
      .eq('id', assignmentId)
      .eq('org_id', org!.id)
      .select()
      .single();
    return { data, error };
  }, [org]);

  // ── Asset Stats ────────────────────────────────────────────
  const fetchAssetStats = useCallback(async () => {
    const { data } = await supabase
      .from('assets')
      .select('status, purchase_price')
      .eq('org_id', org!.id);

    const stats = {
      total: data?.length || 0,
      available: data?.filter(a => a.status === 'available').length || 0,
      assigned: data?.filter(a => a.status === 'assigned').length || 0,
      under_repair: data?.filter(a => a.status === 'under_repair').length || 0,
      retired: data?.filter(a => a.status === 'retired').length || 0,
      total_value: data?.reduce((sum, a) => sum + (a.purchase_price || 0), 0) || 0,
    };
    return stats;
  }, [org]);

  return {
    assets, assetTypes, assignments, loading,
    fetchAssets, upsertAsset, deleteAsset,
    fetchAssetTypes, upsertAssetType, deleteAssetType,
    fetchAssignments, assignAsset, returnAsset,
    signAcknowledgement, fetchAssetStats,
  };
}
