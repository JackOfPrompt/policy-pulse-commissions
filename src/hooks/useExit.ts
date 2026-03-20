import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import type { SeparationRequest, ExitTask, ExitInterview } from '@/types';

export function useExit() {
  const { org } = useOrg();
  const [separations, setSeparations] = useState<SeparationRequest[]>([]);
  const [exitTasks, setExitTasks] = useState<ExitTask[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSeparations = useCallback(async (filters?: {
    status?: SeparationRequest['status'];
    employeeId?: string;
  }) => {
    if (!org?.id) return [];
    setLoading(true);
    let query = supabase
      .from('separation_requests')
      .select(`
        *,
        employee:employees!employee_id(
          id, first_name, last_name, employee_code,
          profile_photo_url, date_of_joining, notice_period_days,
          departments(name), designations(title)
        ),
        actioned_by_employee:employees!actioned_by(first_name, last_name)
      `)
      .eq('org_id', org.id)
      .order('created_at', { ascending: false });

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.employeeId) query = query.eq('employee_id', filters.employeeId);

    const { data } = await query;
    setSeparations((data || []) as SeparationRequest[]);
    setLoading(false);
    return (data || []) as SeparationRequest[];
  }, [org]);

  const submitResignation = useCallback(async (
    employeeId: string,
    requestedDate: string,
    reason: string,
    noticePeriodDays: number
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const lastWorkingDay = new Date(requestedDate);
    lastWorkingDay.setDate(lastWorkingDay.getDate() + noticePeriodDays);

    const { data, error } = await supabase
      .from('separation_requests')
      .insert({
        org_id: org.id,
        employee_id: employeeId,
        separation_type: 'resignation',
        requested_date: requestedDate,
        last_working_day: lastWorkingDay.toISOString().split('T')[0],
        notice_period_days: noticePeriodDays,
        notice_waived: false,
        reason,
        status: 'pending',
      })
      .select().single();
    return { data, error };
  }, [org]);

  const approveSeparation = useCallback(async (
    separationId: string,
    approvedById: string,
    lastWorkingDay: string,
    noticeWaived: boolean
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('separation_requests')
      .update({
        status: 'approved',
        last_working_day: lastWorkingDay,
        notice_waived: noticeWaived,
        actioned_by: approvedById,
        actioned_on: new Date().toISOString(),
      })
      .eq('id', separationId).eq('org_id', org.id)
      .select().single();

    if (!error && data) {
      await supabase
        .from('employees')
        .update({ employment_status: 'on_notice' })
        .eq('id', data.employee_id).eq('org_id', org.id);

      await createDefaultExitTasks(separationId, data.employee_id);
    }
    return { data, error };
  }, [org]);

  const createDefaultExitTasks = useCallback(async (
    separationId: string,
    _employeeId: string
  ) => {
    if (!org?.id) return;
    const defaultTasks = [
      { title: 'Return laptop and peripherals', due_offset: -1 },
      { title: 'Return access card and keys', due_offset: -1 },
      { title: 'Revoke system and software access', due_offset: -1 },
      { title: 'Handover knowledge documentation', due_offset: -5 },
      { title: 'Clear pending loans and advances', due_offset: -3 },
      { title: 'Collect relieving letter', due_offset: 0 },
      { title: 'Process full and final settlement', due_offset: 2 },
      { title: 'Conduct exit interview', due_offset: -2 },
    ];

    const { data: separation } = await supabase
      .from('separation_requests')
      .select('last_working_day')
      .eq('id', separationId).single();

    if (!separation?.last_working_day) return;

    const lwd = new Date(separation.last_working_day);
    const tasks = defaultTasks.map(t => {
      const due = new Date(lwd);
      due.setDate(due.getDate() + t.due_offset);
      return {
        org_id: org.id,
        separation_id: separationId,
        title: t.title,
        due_date: due.toISOString().split('T')[0],
        status: 'pending' as const,
      };
    });

    await supabase.from('exit_tasks').insert(tasks);
  }, [org]);

  const rejectSeparation = useCallback(async (
    separationId: string,
    rejectedById: string
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('separation_requests')
      .update({
        status: 'rejected',
        actioned_by: rejectedById,
        actioned_on: new Date().toISOString(),
      })
      .eq('id', separationId).eq('org_id', org.id)
      .select().single();
    return { data, error };
  }, [org]);

  const completeSeparation = useCallback(async (
    separationId: string,
    employeeId: string
  ) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const [sepResult] = await Promise.all([
      supabase
        .from('separation_requests')
        .update({ status: 'completed' })
        .eq('id', separationId).eq('org_id', org.id),
      supabase
        .from('employees')
        .update({
          employment_status: 'resigned',
          date_of_leaving: new Date().toISOString().split('T')[0],
        })
        .eq('id', employeeId).eq('org_id', org.id),
    ]);
    return { error: sepResult.error };
  }, [org]);

  const fetchExitTasks = useCallback(async (separationId: string) => {
    if (!org?.id) return [];
    const { data } = await supabase
      .from('exit_tasks')
      .select(`
        *,
        assigned_to_employee:employees!assigned_to(first_name, last_name)
      `)
      .eq('separation_id', separationId)
      .eq('org_id', org.id)
      .order('due_date', { ascending: true });
    setExitTasks((data || []) as ExitTask[]);
    return (data || []) as ExitTask[];
  }, [org]);

  const updateExitTask = useCallback(async (
    taskId: string,
    status: ExitTask['status'],
    notes?: string
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('exit_tasks')
      .update({
        status,
        notes,
        completed_on: status === 'completed'
          ? new Date().toISOString().split('T')[0]
          : null,
      })
      .eq('id', taskId).eq('org_id', org.id)
      .select().single();
    if (!error) setExitTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...data } as ExitTask : t));
    return { data, error };
  }, [org]);

  const saveExitInterview = useCallback(async (interview: Partial<ExitInterview>) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('exit_interviews')
      .upsert({ org_id: org.id, ...interview } as any)
      .select().single();
    return { data, error };
  }, [org]);

  return {
    separations, exitTasks, loading,
    fetchSeparations, submitResignation,
    approveSeparation, rejectSeparation, completeSeparation,
    fetchExitTasks, updateExitTask,
    saveExitInterview,
  };
}
