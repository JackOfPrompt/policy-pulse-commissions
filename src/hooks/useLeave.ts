import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format, eachDayOfInterval, parseISO } from 'date-fns';
import type { LeaveType, LeaveBalance, LeaveRequest, Holiday, LeaveApplyForm } from '@/types';

export function useLeave() {
  const { org, orgUser } = useAuth();

  // ── FETCH HOLIDAYS for a year ──
  async function getHolidays(year?: number): Promise<Holiday[]> {
    if (!org?.id) return [];
    const y = year || new Date().getFullYear();
    const { data, error } = await supabase
      .from('holidays')
      .select('*')
      .eq('org_id', org.id)
      .gte('date', `${y}-01-01`)
      .lte('date', `${y}-12-31`)
      .order('date', { ascending: true });
    if (error) throw error;
    return (data || []) as Holiday[];
  }

  // ── CALCULATE BUSINESS DAYS (excludes weekends + holidays + sandwich) ──
  async function calculateLeaveDays(
    fromDate: string,
    toDate: string,
    isHalfDay: boolean,
    orgSettings: { working_days: string[]; sandwich_rule_enabled: boolean }
  ): Promise<{ days: number; sandwichDaysAdded: number; breakdown: Array<{ date: string; type: string }> }> {
    if (isHalfDay) return { days: 0.5, sandwichDaysAdded: 0, breakdown: [] };

    const holidays = await getHolidays();
    const holidayDates = new Set(holidays.map(h => h.date));

    const dayAbbr = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const workingDaySet = new Set(orgSettings.working_days);

    const allDays = eachDayOfInterval({
      start: parseISO(fromDate),
      end: parseISO(toDate),
    });

    const breakdown: Array<{ date: string; type: string }> = [];
    let leaveDays = 0;

    for (const day of allDays) {
      const dateStr = format(day, 'yyyy-MM-dd');
      const abbr = dayAbbr[day.getDay()];

      if (holidayDates.has(dateStr)) {
        breakdown.push({ date: dateStr, type: 'holiday' });
      } else if (!workingDaySet.has(abbr)) {
        breakdown.push({ date: dateStr, type: 'weekend' });
      } else {
        breakdown.push({ date: dateStr, type: 'leave' });
        leaveDays++;
      }
    }

    // Sandwich rule
    let sandwichDaysAdded = 0;
    if (orgSettings.sandwich_rule_enabled && leaveDays > 0) {
      for (let i = 1; i < breakdown.length - 1; i++) {
        if (breakdown[i].type === 'weekend' || breakdown[i].type === 'holiday') {
          const prev = breakdown[i - 1];
          const next = breakdown[i + 1];
          if (prev.type === 'leave' && next.type === 'leave') {
            breakdown[i].type = 'sandwich';
            leaveDays++;
            sandwichDaysAdded++;
          }
        }
      }
    }

    return { days: leaveDays, sandwichDaysAdded, breakdown };
  }

  // ── FETCH LEAVE TYPES ──
  async function getLeaveTypes(): Promise<LeaveType[]> {
    if (!org?.id) return [];
    const { data, error } = await supabase
      .from('leave_types')
      .select('*')
      .eq('org_id', org.id)
      .order('name');
    if (error) throw error;
    return (data || []) as LeaveType[];
  }

  // ── FETCH LEAVE BALANCES for an employee ──
  async function getLeaveBalances(employeeId: string, year?: number): Promise<LeaveBalance[]> {
    if (!org?.id) return [];
    const y = year || new Date().getFullYear();
    const { data, error } = await supabase
      .from('leave_balances')
      .select('*, leave_type:leave_types(*)')
      .eq('org_id', org.id)
      .eq('employee_id', employeeId)
      .eq('year', y);
    if (error) throw error;
    return (data || []) as LeaveBalance[];
  }

  // ── FETCH LEAVE REQUESTS (my own or team) ──
  async function getLeaveRequests(options?: {
    employeeId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    limit?: number;
  }): Promise<LeaveRequest[]> {
    if (!org?.id) return [];

    let query = supabase
      .from('leave_requests')
      .select(`
        *,
        employee:employees!employee_id(id, first_name, last_name, employee_code),
        leave_type:leave_types(name, code, is_paid),
        actioned_by_employee:employees!leave_requests_actioned_by_fkey(first_name, last_name)
      `)
      .eq('org_id', org.id)
      .order('applied_on', { ascending: false });

    if (options?.employeeId) query = query.eq('employee_id', options.employeeId);
    if (options?.status && options.status !== 'all') query = query.eq('status', options.status);
    if (options?.fromDate) query = query.gte('from_date', options.fromDate);
    if (options?.toDate) query = query.lte('to_date', options.toDate);
    if (options?.limit) query = query.limit(options.limit);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as unknown as LeaveRequest[];
  }

  // ── APPLY FOR LEAVE ──
  async function applyLeave(form: LeaveApplyForm): Promise<LeaveRequest> {
    if (!org?.id || !orgUser?.employee_id) throw new Error('No org or employee context');

    // 1. Get org settings
    const { data: settings } = await supabase
      .from('org_settings')
      .select('working_days, sandwich_rule_enabled')
      .eq('org_id', org.id)
      .single();

    // 2. Calculate days
    const { days, sandwichDaysAdded } = await calculateLeaveDays(
      form.from_date,
      form.to_date,
      form.is_half_day,
      {
        working_days: settings?.working_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        sandwich_rule_enabled: settings?.sandwich_rule_enabled ?? true,
      }
    );

    if (days <= 0) throw new Error('Selected dates have no working days. Please choose different dates.');

    // 3. Check balance
    const balances = await getLeaveBalances(orgUser.employee_id);
    const balance = balances.find(b => b.leave_type_id === form.leave_type_id);

    if (!balance) throw new Error('Leave type not found for your account');
    if (balance.balance < days) {
      throw new Error(`Insufficient leave balance. Available: ${balance.balance} days, Requested: ${days} days`);
    }

    // 4. Check for overlapping leave requests
    const { data: overlapping } = await supabase
      .from('leave_requests')
      .select('id, from_date, to_date')
      .eq('org_id', org.id)
      .eq('employee_id', orgUser.employee_id)
      .in('status', ['pending', 'approved'])
      .lte('from_date', form.to_date)
      .gte('to_date', form.from_date);

    if (overlapping && overlapping.length > 0) {
      throw new Error('You already have a leave request for overlapping dates');
    }

    // 5. Upload document if provided
    let document_url: string | undefined;
    if (form.document) {
      const fileName = `leave-docs/${org.id}/${orgUser.employee_id}/${Date.now()}-${form.document.name}`;
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, form.document);
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('documents').getPublicUrl(fileName);
        document_url = urlData.publicUrl;
      }
    }

    // 6. Insert leave request
    const { data, error } = await supabase
      .from('leave_requests')
      .insert({
        org_id: org.id,
        employee_id: orgUser.employee_id,
        leave_type_id: form.leave_type_id,
        from_date: form.from_date,
        to_date: form.to_date,
        days_requested: days,
        half_day_session: form.is_half_day ? (form.half_day_session || null) : null,
        reason: form.reason,
        document_url,
        sandwich_rule_applied: sandwichDaysAdded > 0,
        sandwich_days_added: sandwichDaysAdded,
      })
      .select()
      .single();

    if (error) throw error;
    return data as LeaveRequest;
  }

  // ── APPROVE LEAVE ──
  async function approveLeave(requestId: string): Promise<void> {
    if (!org?.id || !orgUser?.employee_id) return;

    const { data: request, error: fetchErr } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (fetchErr || !request) throw new Error('Leave request not found');

    // Update status
    const { error } = await supabase
      .from('leave_requests')
      .update({
        status: 'approved',
        actioned_by: orgUser.employee_id,
        actioned_on: new Date().toISOString(),
      })
      .eq('id', requestId)
      .eq('org_id', org.id);

    if (error) throw error;

    // Deduct from leave balance manually
    const currentYear = new Date(request.from_date).getFullYear();
    const { data: balanceData } = await supabase
      .from('leave_balances')
      .select('id, used')
      .eq('employee_id', request.employee_id)
      .eq('leave_type_id', request.leave_type_id)
      .eq('year', currentYear)
      .single();

    if (balanceData) {
      await supabase
        .from('leave_balances')
        .update({ used: balanceData.used + request.days_requested })
        .eq('id', balanceData.id);
    }
  }

  // ── REJECT LEAVE ──
  async function rejectLeave(requestId: string, rejectionNote: string): Promise<void> {
    if (!org?.id || !orgUser?.employee_id) return;
    if (!rejectionNote.trim()) throw new Error('Rejection reason is required');

    const { error } = await supabase
      .from('leave_requests')
      .update({
        status: 'rejected',
        rejection_note: rejectionNote,
        actioned_by: orgUser.employee_id,
        actioned_on: new Date().toISOString(),
      })
      .eq('id', requestId)
      .eq('org_id', org.id);

    if (error) throw error;
  }

  // ── CANCEL / WITHDRAW LEAVE ──
  async function cancelLeave(requestId: string): Promise<void> {
    if (!org?.id) return;

    const { data: request } = await supabase
      .from('leave_requests')
      .select('status, days_requested, employee_id, leave_type_id, from_date')
      .eq('id', requestId)
      .single();

    if (!request) throw new Error('Leave request not found');
    if (!['pending', 'approved'].includes(request.status!)) {
      throw new Error('Only pending or approved leaves can be cancelled');
    }

    const newStatus = request.status === 'approved' ? 'withdrawn' : 'cancelled';

    const { error } = await supabase
      .from('leave_requests')
      .update({ status: newStatus })
      .eq('id', requestId)
      .eq('org_id', org.id);

    if (error) throw error;

    // If was approved, add back to balance
    if (request.status === 'approved') {
      const currentYear = new Date(request.from_date).getFullYear();
      const { data: balanceData } = await supabase
        .from('leave_balances')
        .select('id, used')
        .eq('employee_id', request.employee_id)
        .eq('leave_type_id', request.leave_type_id)
        .eq('year', currentYear)
        .single();

      if (balanceData) {
        await supabase
          .from('leave_balances')
          .update({ used: Math.max(balanceData.used - request.days_requested, 0) })
          .eq('id', balanceData.id);
      }
    }
  }

  // ── SAVE HOLIDAY ──
  async function saveHoliday(holiday: Omit<Holiday, 'id' | 'org_id'>, id?: string): Promise<void> {
    if (!org?.id) return;
    if (id) {
      const { error } = await supabase.from('holidays').update(holiday).eq('id', id).eq('org_id', org.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('holidays').insert({ ...holiday, org_id: org.id });
      if (error) throw error;
    }
  }

  // ── DELETE HOLIDAY ──
  async function deleteHoliday(id: string): Promise<void> {
    if (!org?.id) return;
    const { error } = await supabase.from('holidays').delete().eq('id', id).eq('org_id', org.id);
    if (error) throw error;
  }

  // ── SAVE LEAVE TYPE ──
  async function saveLeaveType(lt: Omit<LeaveType, 'id' | 'org_id'>, id?: string): Promise<void> {
    if (!org?.id) return;
    if (id) {
      const { error } = await supabase.from('leave_types').update(lt).eq('id', id).eq('org_id', org.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('leave_types').insert({ ...lt, org_id: org.id });
      if (error) throw error;
    }
  }

  return {
    getHolidays,
    calculateLeaveDays,
    getLeaveTypes,
    getLeaveBalances,
    getLeaveRequests,
    applyLeave,
    approveLeave,
    rejectLeave,
    cancelLeave,
    saveHoliday,
    deleteHoliday,
    saveLeaveType,
  };
}
