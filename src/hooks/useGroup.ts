// ============================================================
// FILE: src/hooks/useGroup.ts
// Group-level hook for holding company / multi-entity access
// ============================================================

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

// ── Types ─────────────────────────────────────────────────────
export interface OrganizationGroup {
  id: string
  name: string
  slug: string
  logo_url?: string
  billing_mode: 'consolidated' | 'per_subsidiary'
  status: string
  plan_id?: string
  created_at: string
}

export interface GroupUser {
  id: string
  group_id: string
  user_id: string
  role: 'group_super_admin' | 'group_hr_admin'
  home_org_id?: string
  is_active: boolean
}

export interface Subsidiary {
  id: string
  name: string
  slug: string
  subsidiary_code?: string
  status: string
  email: string
  logo_url?: string
  active_employees?: number
  present_today?: number
  pending_leaves?: number
  open_tickets?: number
}

export interface GroupStats {
  total_employees: number
  present_today: number
  on_leave_today: number
  pending_leaves: number
  total_subsidiaries: number
  group_revenue_mtd: number
  new_joiners_month: number
  on_notice: number
  shared_employees?: number
  pending_transfers?: number
  subsidiaries: Subsidiary[]
  billing_this_month?: any
}

export interface EmployeeTransfer {
  id: string
  group_id: string
  employee_id: string
  from_org_id: string
  to_org_id: string
  transfer_date: string
  reason?: string
  transfer_type: 'permanent' | 'deputation' | 'secondment'
  status: 'pending' | 'approved' | 'completed' | 'cancelled'
  new_designation?: string
  new_department?: string
  new_ctc?: number
  created_at: string
  // Joined
  employee?: any
  from_org?: any
  to_org?: any
}

export interface GroupHoliday {
  id: string
  group_id: string
  name: string
  date: string
  holiday_type: string
  applicable_to?: string[]
}

export interface GroupLeaveType {
  id: string
  group_id: string
  name: string
  code: string
  days_per_year: number
  carry_forward: boolean
  max_carry_forward: number
  is_paid: boolean
  applicable_to?: string[]
}

// ─────────────────────────────────────────────────────────────
export function useGroup() {
  const { user } = useAuth()
  const [group, setGroup]               = useState<OrganizationGroup | null>(null)
  const [groupUser, setGroupUser]       = useState<GroupUser | null>(null)
  const [subsidiaries, setSubsidiaries] = useState<Subsidiary[]>([])
  const [isGroupAdmin, setIsGroupAdmin] = useState(false)
  const [isLoading, setIsLoading]       = useState(true)

  // ── Boot: check if current user is a group admin ──────────
  useEffect(() => {
    if (!user) { setIsLoading(false); return }

    const load = async () => {
      const { data: gu } = await supabase
        .from('group_users')
        .select('*, group:organization_groups(*)')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single()

      if (gu) {
        setGroupUser(gu as unknown as GroupUser)
        setGroup((gu as any).group as OrganizationGroup)
        setIsGroupAdmin(true)
      }
      setIsLoading(false)
    }
    load()
  }, [user])

  // ── Group dashboard stats ─────────────────────────────────
  const fetchGroupStats = useCallback(async (): Promise<GroupStats | null> => {
    if (!group) return null
    const { data } = await supabase.rpc('get_group_dashboard_stats', { p_group_id: group.id })
    const stats = data as unknown as GroupStats
    if (stats?.subsidiaries) setSubsidiaries(stats.subsidiaries)
    return stats
  }, [group])

  // ── Attendance report across all subsidiaries ─────────────
  const fetchGroupAttendanceReport = useCallback(async (date?: string) => {
    if (!group) return []
    const { data } = await supabase.rpc('get_group_attendance_report', {
      p_group_id: group.id,
      p_date: date || new Date().toISOString().split('T')[0],
    })
    return data || []
  }, [group])

  // ── Fetch all subsidiaries ────────────────────────────────
  const fetchSubsidiaries = useCallback(async () => {
    if (!group) return []
    const { data } = await supabase
      .from('organizations')
      .select('*')
      .eq('group_id', group.id)
      .order('name')
    setSubsidiaries((data || []) as unknown as Subsidiary[])
    return (data || []) as unknown as Subsidiary[]
  }, [group])

  // ── Switch active subsidiary (for group admin browsing) ───
  const selectSubsidiary = useCallback((orgId: string | null) => {
    if (orgId) sessionStorage.setItem('group_selected_org', orgId)
    else sessionStorage.removeItem('group_selected_org')
  }, [])

  const getSelectedSubsidiary = useCallback((): string | null => {
    return sessionStorage.getItem('group_selected_org')
  }, [])

  // ── Employee transfers ────────────────────────────────────
  const fetchTransfers = useCallback(async (status?: string) => {
    if (!group) return []
    let query = supabase
      .from('employee_transfers')
      .select(`
        *,
        employee:employees!employee_id(first_name, last_name, employee_code),
        from_org:organizations!from_org_id(name, subsidiary_code),
        to_org:organizations!to_org_id(name, subsidiary_code)
      `)
      .eq('group_id', group.id)
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    const { data } = await query
    return (data || []) as unknown as EmployeeTransfer[]
  }, [group])

  const initiateTransfer = useCallback(async (params: {
    employee_id: string
    from_org_id: string
    to_org_id: string
    transfer_date: string
    reason: string
    transfer_type?: string
    new_designation?: string
    new_department?: string
    new_ctc?: number
  }) => {
    if (!group) return { error: 'No group context' }
    const { data, error } = await supabase.rpc('initiate_employee_transfer', {
      p_group_id:        group.id,
      p_employee_id:     params.employee_id,
      p_from_org_id:     params.from_org_id,
      p_to_org_id:       params.to_org_id,
      p_transfer_date:   params.transfer_date,
      p_reason:          params.reason,
      p_transfer_type:   params.transfer_type || 'permanent',
      p_new_designation: params.new_designation || null,
      p_new_department:  params.new_department  || null,
      p_new_ctc:         params.new_ctc         || null,
    })
    return { data, error }
  }, [group])

  const approveTransfer = useCallback(async (transferId: string) => {
    const { error } = await supabase
      .from('employee_transfers')
      .update({ status: 'approved', approved_by: user?.id, approved_at: new Date().toISOString() })
      .eq('id', transferId)
    return { error }
  }, [user])

  const completeTransfer = useCallback(async (transferId: string) => {
    const { data, error } = await supabase.rpc('complete_employee_transfer', {
      p_transfer_id: transferId,
    })
    return { data, error }
  }, [])

  // ── Create new subsidiary ─────────────────────────────────
  const createSubsidiary = useCallback(async (params: {
    name: string
    slug: string
    subsidiary_code: string
    email: string
    phone?: string
    city?: string
    state?: string
    gstin?: string
  }) => {
    if (!group) return { error: 'No group context' }
    const { data, error } = await supabase.rpc('create_subsidiary', {
      p_group_id:        group.id,
      p_name:            params.name,
      p_slug:            params.slug,
      p_subsidiary_code: params.subsidiary_code,
      p_email:           params.email,
      p_phone:           params.phone    || null,
      p_city:            params.city     || null,
      p_state:           params.state    || null,
      p_gstin:           params.gstin    || null,
    })
    if (!error) await fetchSubsidiaries()
    return { data, error }
  }, [group, fetchSubsidiaries])

  // ── Shared group resources ────────────────────────────────
  const fetchGroupHolidays = useCallback(async (): Promise<GroupHoliday[]> => {
    if (!group) return []
    const { data } = await supabase
      .from('group_holidays')
      .select('*')
      .eq('group_id', group.id)
      .order('date')
    return (data || []) as unknown as GroupHoliday[]
  }, [group])

  const upsertGroupHoliday = useCallback(async (holiday: Partial<GroupHoliday>) => {
    if (!group) return { error: 'No group' }
    const payload = { ...holiday, group_id: group.id }
    const { data, error } = await supabase
      .from('group_holidays')
      .upsert(payload as any)
      .select().single()
    return { data, error }
  }, [group])

  const deleteGroupHoliday = useCallback(async (holidayId: string) => {
    const { error } = await supabase.from('group_holidays').delete().eq('id', holidayId)
    return { error }
  }, [])

  const fetchGroupLeaveTypes = useCallback(async (): Promise<GroupLeaveType[]> => {
    if (!group) return []
    const { data } = await supabase
      .from('group_leave_types')
      .select('*')
      .eq('group_id', group.id)
      .order('name')
    return (data || []) as unknown as GroupLeaveType[]
  }, [group])

  const syncLeaveTypesToOrg = useCallback(async (orgId: string) => {
    if (!group) return { error: 'No group' }
    const { data, error } = await supabase.rpc('sync_group_leave_types_to_org', {
      p_group_id: group.id,
      p_org_id: orgId,
    })
    return { data, error }
  }, [group])

  // ── Group announcements ───────────────────────────────────
  const fetchGroupAnnouncements = useCallback(async () => {
    if (!group) return []
    const { data } = await supabase
      .from('group_announcements')
      .select('*')
      .eq('group_id', group.id)
      .order('published_at', { ascending: false })
    return data || []
  }, [group])

  const createGroupAnnouncement = useCallback(async (ann: {
    title: string
    body: string
    type: string
    target_orgs?: string[]
    is_pinned?: boolean
    expires_at?: string
  }) => {
    if (!group) return { error: 'No group' }
    const { data, error } = await supabase
      .from('group_announcements')
      .insert({ ...ann, group_id: group.id, created_by: user?.id } as any)
      .select().single()
    return { data, error }
  }, [group, user])

  // ── Group billing ─────────────────────────────────────────
  const fetchGroupInvoices = useCallback(async () => {
    if (!group) return []
    const { data } = await supabase
      .from('group_billing_invoices')
      .select('*')
      .eq('group_id', group.id)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
    return data || []
  }, [group])

  const generateGroupInvoice = useCallback(async (month: number, year: number) => {
    if (!group) return { error: 'No group' }
    const { data, error } = await supabase.rpc('generate_group_invoice', {
      p_group_id: group.id,
      p_month: month,
      p_year: year,
    })
    return { data, error }
  }, [group])

  // ── Fetch group billing summary ───────────────────────────
  const fetchGroupBillingSummary = useCallback(async (month: number, year: number) => {
    if (!group) return null
    const { data, error } = await supabase.rpc('get_group_billing_summary', {
      p_group_id: group.id,
      p_month: month,
      p_year: year,
    })
    return { data, error }
  }, [group])

  // ── Add group user (invite) ───────────────────────────────
  const addGroupUser = useCallback(async (params: {
    user_id: string
    role: 'group_super_admin' | 'group_hr_admin'
    home_org_id?: string
  }) => {
    if (!group) return { error: 'No group' }
    const { data, error } = await supabase
      .from('group_users')
      .insert({ ...params, group_id: group.id } as any)
      .select().single()
    return { data, error }
  }, [group])

  // ── Mark employee as shared ───────────────────────────────
  const markEmployeeAsShared = useCallback(async (employeeId: string) => {
    if (!group) return { error: 'No group' }
    const { data, error } = await supabase.rpc('mark_employee_as_shared', {
      p_employee_id: employeeId,
      p_group_id: group.id,
    })
    return { data, error }
  }, [group])

  // ── Fetch group employees ─────────────────────────────────
  const fetchGroupEmployees = useCallback(async (scope?: string, search?: string, limit?: number, offset?: number) => {
    if (!group) return { employees: [], total: 0 }
    const { data, error } = await supabase.rpc('get_group_employees', {
      p_group_id: group.id,
      p_scope: scope || 'all',
      p_search: search || null,
      p_limit: limit || 50,
      p_offset: offset || 0,
    })
    if (error) return { employees: [], total: 0 }
    const result = data as unknown as { employees: any[]; total: number }
    return result || { employees: [], total: 0 }
  }, [group])

  const isGroupSuperAdmin = groupUser?.role === 'group_super_admin'
  const isGroupHRAdmin    = ['group_super_admin', 'group_hr_admin'].includes(groupUser?.role || '')

  return {
    // State
    group, groupUser, subsidiaries, isGroupAdmin,
    isGroupSuperAdmin, isGroupHRAdmin, isLoading,
    // Navigation
    selectSubsidiary, getSelectedSubsidiary,
    // Stats & reports
    fetchGroupStats, fetchGroupAttendanceReport,
    // Subsidiaries
    fetchSubsidiaries, createSubsidiary,
    // Transfers
    fetchTransfers, initiateTransfer, approveTransfer, completeTransfer,
    // Shared resources
    fetchGroupHolidays, upsertGroupHoliday, deleteGroupHoliday,
    fetchGroupLeaveTypes, syncLeaveTypesToOrg,
    // Announcements
    fetchGroupAnnouncements, createGroupAnnouncement,
    // Billing
    fetchGroupInvoices, generateGroupInvoice, fetchGroupBillingSummary,
    // Employees
    fetchGroupEmployees, markEmployeeAsShared,
    // Team
    addGroupUser,
  }
}
