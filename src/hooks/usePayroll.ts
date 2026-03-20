import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type {
  PayrollRun,
  Payslip,
  EmployeeSalary,
  SalaryStructure,
  SalaryComponent,
  EmployeeLoan,
} from '@/types';
import {
  calculateSalaryBreakdown,
  applyAttendanceProration,
  applyAdjustments,
} from '@/lib/payrollCalculator';
import { format, getDaysInMonth } from 'date-fns';

export function usePayroll() {
  const { org } = useAuth();
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>([]);
  const [loans, setLoans] = useState<EmployeeLoan[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Salary Structures ──────────────────────────────────────
  const fetchSalaryStructures = useCallback(async () => {
    if (!org) return [];
    const { data } = await supabase
      .from('salary_structures')
      .select('*, components:salary_components(*)')
      .eq('org_id', org.id)
      .eq('is_active', true)
      .order('name');
    setSalaryStructures((data as SalaryStructure[]) || []);
    return (data as SalaryStructure[]) || [];
  }, [org]);

  const upsertSalaryStructure = useCallback(
    async (structure: Partial<SalaryStructure> & { components: Partial<SalaryComponent>[] }) => {
      if (!org) return { error: new Error('No org') };
      const { components, ...structureData } = structure;

      const { data: saved, error } = await supabase
        .from('salary_structures')
        .upsert({ org_id: org.id, ...structureData } as any)
        .select()
        .single();
      if (error) return { error };

      // Replace all components
      await supabase
        .from('salary_components')
        .delete()
        .eq('structure_id', saved.id)
        .eq('org_id', org.id);

      if (components.length > 0) {
        await supabase.from('salary_components').insert(
          components.map((c, i) => ({
            org_id: org.id,
            structure_id: saved.id,
            ...c,
            display_order: i + 1,
          }))
        );
      }
      await fetchSalaryStructures();
      return { data: saved, error: null };
    },
    [org, fetchSalaryStructures]
  );

  // ── Employee Salaries ──────────────────────────────────────
  const getEmployeeSalary = useCallback(
    async (employeeId: string) => {
      if (!org) return null;
      const { data } = await supabase
        .from('employee_salaries')
        .select('*, structure:salary_structures(*, components:salary_components(*))')
        .eq('org_id', org.id)
        .eq('employee_id', employeeId)
        .is('effective_to', null)
        .order('effective_from', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data as EmployeeSalary | null;
    },
    [org]
  );

  const setEmployeeSalary = useCallback(
    async (
      employeeId: string,
      ctcAnnual: number,
      structureId: string,
      effectiveFrom: string,
      createdBy: string
    ) => {
      if (!org) return { data: null, error: new Error('No org') };
      // Close previous salary
      await supabase
        .from('employee_salaries')
        .update({ effective_to: effectiveFrom })
        .eq('org_id', org.id)
        .eq('employee_id', employeeId)
        .is('effective_to', null);

      // Insert new
      const { data, error } = await supabase
        .from('employee_salaries')
        .insert({
          org_id: org.id,
          employee_id: employeeId,
          ctc_annual: ctcAnnual,
          structure_id: structureId,
          effective_from: effectiveFrom,
          created_by: createdBy,
        })
        .select()
        .single();
      return { data, error };
    },
    [org]
  );

  // ── Payroll Runs ───────────────────────────────────────────
  const fetchPayrollRuns = useCallback(async () => {
    if (!org) return [];
    setLoading(true);
    const { data } = await supabase
      .from('payroll_runs')
      .select('*')
      .eq('org_id', org.id)
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    setPayrollRuns((data as PayrollRun[]) || []);
    setLoading(false);
    return (data as PayrollRun[]) || [];
  }, [org]);

  // ── CORE: Generate Payroll for a month ─────────────────────
  const generatePayroll = useCallback(
    async (
      month: number,
      year: number,
      runById: string
    ): Promise<{ run: PayrollRun; payslips: Payslip[]; errors: string[] }> => {
      if (!org) throw new Error('No org');
      setLoading(true);
      const errors: string[] = [];

      // 1. Create payroll run record
      const { data: run, error: runError } = await supabase
        .from('payroll_runs')
        .insert({
          org_id: org.id,
          month,
          year,
          status: 'processing',
          run_by: runById,
        })
        .select()
        .single();

      if (runError) {
        setLoading(false);
        throw new Error(runError.message);
      }

      // 2. Fetch all active employees
      const { data: employees } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_code')
        .eq('org_id', org.id)
        .eq('employment_status', 'active');

      if (!employees?.length) {
        await supabase.from('payroll_runs').update({ status: 'draft' }).eq('id', run.id);
        setLoading(false);
        return { run: run as unknown as PayrollRun, payslips: [], errors: ['No active employees found'] };
      }

      // 3. Fetch org settings
      const { data: orgSettings } = await supabase
        .from('org_settings')
        .select('working_days')
        .eq('org_id', org.id)
        .single();

      const workingDaysOfWeek = orgSettings?.working_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

      // 4. Calculate working days in month
      const daysInMonth = getDaysInMonth(new Date(year, month - 1));
      let workingDaysCount = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month - 1, d);
        const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
        if (workingDaysOfWeek.includes(dayName)) workingDaysCount++;
      }

      // 5. Fetch holidays for the month
      const monthStartStr = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
      const monthEndStr = format(new Date(year, month - 1, daysInMonth), 'yyyy-MM-dd');

      const { data: holidays } = await supabase
        .from('holidays')
        .select('date')
        .eq('org_id', org.id)
        .gte('date', monthStartStr)
        .lte('date', monthEndStr);

      const holidaySet = new Set((holidays || []).map((h) => h.date));

      // 6. Fetch active loans for deduction
      const { data: activeLoans } = await supabase
        .from('employee_loans')
        .select('*')
        .eq('org_id', org.id)
        .eq('status', 'active');

      const loanMap = new Map<string, number>();
      (activeLoans || []).forEach((loan) => {
        loanMap.set(loan.employee_id, (loanMap.get(loan.employee_id) || 0) + (loan.emi_amount || 0));
      });

      // 7. Process each employee
      const generatedPayslips: Payslip[] = [];
      let totalGross = 0,
        totalDeductions = 0,
        totalNet = 0;
      let totalPfEmployer = 0,
        totalTds = 0;

      for (const emp of employees) {
        try {
          const salary = await getEmployeeSalary(emp.id);
          if (!salary) {
            errors.push(`${emp.employee_code} ${emp.first_name}: No salary defined — skipped`);
            continue;
          }

          // Get attendance for month
          const { data: attLogs } = await supabase
            .from('attendance_logs')
            .select('status, date')
            .eq('org_id', org.id)
            .eq('employee_id', emp.id)
            .gte('date', monthStartStr)
            .lte('date', monthEndStr);

          const attMap = new Map((attLogs || []).map((l) => [l.date, l.status]));

          let daysPresent = 0,
            daysLeave = 0,
            daysAbsent = 0,
            daysHoliday = 0;

          for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = format(new Date(year, month - 1, d), 'yyyy-MM-dd');
            const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][
              new Date(year, month - 1, d).getDay()
            ];
            const isWorking = workingDaysOfWeek.includes(dayName);
            if (!isWorking) continue;
            if (holidaySet.has(dateStr)) {
              daysHoliday++;
              continue;
            }

            const status = attMap.get(dateStr);
            if (status === 'present' || status === 'late') daysPresent++;
            else if (status === 'half_day') {
              daysPresent += 0.5;
              daysAbsent += 0.5;
            } else if (status === 'on_leave') daysLeave++;
            else daysAbsent++;
          }

          const effectiveWorkingDays = workingDaysCount - daysHoliday;

          // Calculate base breakdown
          const base = calculateSalaryBreakdown(salary.ctc_annual);

          // Apply proration
          const { prorated, absent_deduction } = applyAttendanceProration(base, {
            working_days: effectiveWorkingDays,
            days_present: daysPresent,
            days_paid_leave: daysLeave,
            days_absent: daysAbsent,
          });

          // Apply adjustments
          const loanDeduction = loanMap.get(emp.id) || 0;
          const { final_gross, final_deductions, final_net, breakdown } = applyAdjustments(
            prorated,
            {
              working_days: effectiveWorkingDays,
              days_present: daysPresent,
              days_paid_leave: daysLeave,
              days_absent: daysAbsent,
              loan_deduction: loanDeduction,
            },
            absent_deduction
          );

          // Insert payslip
          const { data: payslip } = await supabase
            .from('payslips')
            .insert({
              org_id: org.id,
              payroll_run_id: run.id,
              employee_id: emp.id,
              month,
              year,
              working_days: effectiveWorkingDays,
              days_present: daysPresent,
              days_leave: daysLeave,
              days_absent: daysAbsent,
              days_paid_leave: daysLeave,
              ...breakdown,
              is_published: false,
            })
            .select()
            .single();

          if (payslip) {
            generatedPayslips.push(payslip as Payslip);
            totalGross += final_gross;
            totalDeductions += final_deductions;
            totalNet += final_net;
            totalPfEmployer += prorated.pf_employer;
            totalTds += prorated.tds_monthly;
          }

          // Record loan repayment if applicable
          if (loanDeduction > 0 && payslip) {
            const empLoan = activeLoans?.find((l) => l.employee_id === emp.id);
            if (empLoan) {
              await supabase.from('loan_repayments').insert({
                org_id: org.id,
                loan_id: empLoan.id,
                employee_id: emp.id,
                payslip_id: payslip.id,
                month,
                year,
                amount: loanDeduction,
                status: 'deducted',
              });
            }
          }
        } catch (err: any) {
          errors.push(`${emp.employee_code}: ${err.message}`);
        }
      }

      // 8. Update payroll run totals
      await supabase
        .from('payroll_runs')
        .update({
          status: 'draft',
          total_gross: totalGross,
          total_deductions: totalDeductions,
          total_net: totalNet,
          total_employer_pf: totalPfEmployer,
          total_tds: totalTds,
        })
        .eq('id', run.id);

      setLoading(false);
      return { run: run as unknown as PayrollRun, payslips: generatedPayslips, errors };
    },
    [org, getEmployeeSalary]
  );

  // ── Approve payroll run ────────────────────────────────────
  const approvePayrollRun = useCallback(
    async (runId: string, approvedById: string) => {
      if (!org) return { data: null, error: new Error('No org') };
      const { data, error } = await supabase
        .from('payroll_runs')
        .update({
          status: 'approved',
          approved_by: approvedById,
          approved_at: new Date().toISOString(),
        })
        .eq('id', runId)
        .eq('org_id', org.id)
        .select()
        .single();
      return { data, error };
    },
    [org]
  );

  // ── Publish payslips ───────────────────────────────────────
  const publishPayslips = useCallback(
    async (runId: string) => {
      if (!org) return { error: new Error('No org') };
      const { error } = await supabase
        .from('payslips')
        .update({ is_published: true, published_at: new Date().toISOString() })
        .eq('payroll_run_id', runId)
        .eq('org_id', org.id);
      return { error };
    },
    [org]
  );

  // ── Fetch payslips for a run ───────────────────────────────
  const fetchPayslips = useCallback(
    async (runId: string) => {
      if (!org) return [];
      setLoading(true);
      const { data } = await supabase
        .from('payslips')
        .select(
          `
          *,
          employee:employees!employee_id(
            id, first_name, last_name, employee_code,
            pan, uan, bank_name, bank_account_no, bank_ifsc,
            profile_photo_url,
            departments(name),
            designations(title)
          )
        `
        )
        .eq('payroll_run_id', runId)
        .eq('org_id', org.id)
        .order('employee_id');
      setPayslips((data as Payslip[]) || []);
      setLoading(false);
      return (data as Payslip[]) || [];
    },
    [org]
  );

  // ── Employee payslip history ───────────────────────────────
  const fetchEmployeePayslips = useCallback(
    async (employeeId: string) => {
      if (!org) return [];
      const { data } = await supabase
        .from('payslips')
        .select('*')
        .eq('org_id', org.id)
        .eq('employee_id', employeeId)
        .eq('is_published', true)
        .order('year', { ascending: false })
        .order('month', { ascending: false });
      return (data as Payslip[]) || [];
    },
    [org]
  );

  // ── Loans ──────────────────────────────────────────────────
  const fetchLoans = useCallback(
    async (employeeId?: string) => {
      if (!org) return [];
      let query = supabase
        .from('employee_loans')
        .select(
          `
          *,
          employee:employees!employee_id(first_name, last_name, employee_code)
        `
        )
        .eq('org_id', org.id)
        .order('created_at', { ascending: false });
      if (employeeId) query = query.eq('employee_id', employeeId);
      const { data } = await query;
      setLoans((data as EmployeeLoan[]) || []);
      return (data as EmployeeLoan[]) || [];
    },
    [org]
  );

  const approveLoan = useCallback(
    async (loanId: string, approvedById: string) => {
      if (!org) return { data: null, error: new Error('No org') };
      // First get the loan to know total_amount
      const { data: loan } = await supabase
        .from('employee_loans')
        .select('total_amount')
        .eq('id', loanId)
        .eq('org_id', org.id)
        .single();

      const { data, error } = await supabase
        .from('employee_loans')
        .update({
          status: 'active',
          approved_by: approvedById,
          disbursed_on: new Date().toISOString().split('T')[0],
          disbursed_amount: loan?.total_amount ?? 0,
        })
        .eq('id', loanId)
        .eq('org_id', org.id)
        .select()
        .single();
      return { data, error };
    },
    [org]
  );

  return {
    payrollRuns,
    payslips,
    salaryStructures,
    loans,
    loading,
    fetchPayrollRuns,
    generatePayroll,
    approvePayrollRun,
    publishPayslips,
    fetchPayslips,
    fetchEmployeePayslips,
    fetchSalaryStructures,
    upsertSalaryStructure,
    getEmployeeSalary,
    setEmployeeSalary,
    fetchLoans,
    approveLoan,
  };
}
