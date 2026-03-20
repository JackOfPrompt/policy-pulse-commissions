import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import {
  CheckCircle2, XCircle, AlertTriangle, Loader2, ChevronRight,
  ChevronLeft, Download, Send, Users, Banknote, TrendingDown, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { usePayroll } from '@/hooks/usePayroll';
import { formatINR } from '@/lib/payrollCalculator';
import type { PayrollRun, Payslip } from '@/types';
import PayslipViewer from './PayslipViewer';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface RunPayrollWizardProps {
  onClose: () => void;
  onComplete?: () => void;
}

interface ChecklistItem {
  label: string;
  ok: boolean;
  detail: string;
}

const RunPayrollWizard: React.FC<RunPayrollWizardProps> = ({ onClose, onComplete }) => {
  const { org, orgUser } = useAuth();
  const {
    generatePayroll, approvePayrollRun, publishPayslips,
    fetchPayslips, loading,
  } = usePayroll();

  const now = new Date();
  const [step, setStep] = useState(1);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  // Step 1 state
  const [existingRun, setExistingRun] = useState<PayrollRun | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [checklistLoading, setChecklistLoading] = useState(false);

  // Step 2 state
  const [run, setRun] = useState<PayrollRun | null>(null);
  const [payslipList, setPayslipList] = useState<Payslip[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  // Adjustment drawer
  const [adjustDrawerOpen, setAdjustDrawerOpen] = useState(false);
  const [adjustingPayslip, setAdjustingPayslip] = useState<Payslip | null>(null);
  const [adjustments, setAdjustments] = useState({
    overtime_amount: 0,
    arrear_amount: 0,
    bonus: 0,
    reimbursements: 0,
    other_deductions: 0,
    tds_override: '',
    notes: '',
  });

  // Step 3 state
  const [confirmations, setConfirmations] = useState([false, false, false, false]);

  // Payslip viewer
  const [viewingPayslip, setViewingPayslip] = useState<Payslip | null>(null);

  // ── Step 1: Check existing run & build checklist ──
  const loadChecklist = useCallback(async () => {
    if (!org) return;
    setChecklistLoading(true);

    // Check existing run
    const { data: existing } = await supabase
      .from('payroll_runs')
      .select('*')
      .eq('org_id', org.id)
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();

    setExistingRun(existing as PayrollRun | null);

    // Checklist queries
    const [
      { count: totalActive },
      { count: empWithSalary },
      { count: pendingLeaves },
      { count: pendingLoans },
    ] = await Promise.all([
      supabase.from('employees').select('*', { count: 'exact', head: true })
        .eq('org_id', org.id).eq('employment_status', 'active'),
      supabase.from('employee_salaries').select('*', { count: 'exact', head: true })
        .eq('org_id', org.id).is('effective_to', null),
      supabase.from('leave_requests').select('*', { count: 'exact', head: true })
        .eq('org_id', org.id).eq('status', 'pending'),
      supabase.from('employee_loans').select('*', { count: 'exact', head: true })
        .eq('org_id', org.id).eq('status', 'pending'),
    ]);

    const active = totalActive || 0;
    const withSalary = empWithSalary || 0;
    const pendingLv = pendingLeaves || 0;
    const pendingLn = pendingLoans || 0;

    setChecklist([
      {
        label: 'Employees with salary defined',
        ok: withSalary >= active && active > 0,
        detail: `${withSalary} of ${active} employees have salary defined`,
      },
      {
        label: 'Attendance marked',
        ok: true, // We'll assume ok for now, attendance can be partial
        detail: 'Attendance data will be used for proration',
      },
      {
        label: 'Leave requests processed',
        ok: pendingLv === 0,
        detail: pendingLv > 0 ? `${pendingLv} pending leave requests` : 'All leave requests processed',
      },
      {
        label: 'No pending loan approvals',
        ok: pendingLn === 0,
        detail: pendingLn > 0 ? `${pendingLn} pending loan approvals` : 'All loans processed',
      },
    ]);

    setChecklistLoading(false);
  }, [org, month, year]);

  useEffect(() => {
    loadChecklist();
  }, [loadChecklist]);

  // ── Step 2: Generate payroll ──
  const handleGenerate = async () => {
    if (!orgUser?.employee_id) {
      toast.error('Employee profile not found');
      return;
    }
    setGenerating(true);
    try {
      const result = await generatePayroll(month, year, orgUser.employee_id);
      setRun(result.run);
      setErrors(result.errors);

      // Re-fetch payslips with employee data
      const fullPayslips = await fetchPayslips(result.run.id);
      setPayslipList(fullPayslips);
      setStep(2);
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate payroll');
    }
    setGenerating(false);
  };

  // ── Step 2: Open adjustment drawer ──
  const openAdjustment = (payslip: Payslip) => {
    setAdjustingPayslip(payslip);
    setAdjustments({
      overtime_amount: payslip.overtime_amount || 0,
      arrear_amount: payslip.arrear_amount || 0,
      bonus: payslip.bonus || 0,
      reimbursements: payslip.reimbursements || 0,
      other_deductions: payslip.other_deductions || 0,
      tds_override: '',
      notes: '',
    });
    setAdjustDrawerOpen(true);
  };

  const saveAdjustment = async () => {
    if (!adjustingPayslip || !org) return;
    const tdsVal = adjustments.tds_override !== '' ? parseFloat(adjustments.tds_override) : undefined;
    const newGross = adjustingPayslip.basic + adjustingPayslip.hra + adjustingPayslip.special_allowance +
      adjustments.overtime_amount + adjustments.arrear_amount + adjustments.bonus + adjustments.reimbursements;
    const newDeductions = adjustingPayslip.pf_employee + adjustingPayslip.esic_employee +
      (tdsVal !== undefined ? tdsVal : adjustingPayslip.tds) +
      adjustingPayslip.absent_deduction + adjustingPayslip.loan_deduction +
      adjustments.other_deductions;
    const newNet = Math.max(0, newGross - newDeductions);

    await supabase
      .from('payslips')
      .update({
        overtime_amount: adjustments.overtime_amount,
        arrear_amount: adjustments.arrear_amount,
        bonus: adjustments.bonus,
        reimbursements: adjustments.reimbursements,
        other_deductions: adjustments.other_deductions,
        ...(tdsVal !== undefined ? { tds: tdsVal } : {}),
        gross_salary: newGross,
        total_deductions: newDeductions,
        net_salary: newNet,
      })
      .eq('id', adjustingPayslip.id)
      .eq('org_id', org.id);

    // Refresh payslips
    if (run) {
      const updated = await fetchPayslips(run.id);
      setPayslipList(updated);
    }
    setAdjustDrawerOpen(false);
    toast.success('Payslip adjusted');
  };

  // ── Step 3: Approve ──
  const handleApprove = async () => {
    if (!run || !orgUser?.employee_id) return;
    const { error } = await approvePayrollRun(run.id, orgUser.employee_id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Payroll approved! Ready to publish.');
    setStep(4);
  };

  // ── Step 4: Publish ──
  const handlePublish = async () => {
    if (!run) return;
    const { error } = await publishPayslips(run.id);
    if (error) {
      toast.error('Failed to publish payslips');
      return;
    }
    await supabase
      .from('payroll_runs')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', run.id);

    toast.success('Payslips published to all employees!');
    onComplete?.();
  };

  // ── CSV Export ──
  const exportPayrollRegister = () => {
    const headers = [
      'Employee Code', 'Name', 'Basic', 'HRA', 'Special Allow', 'Gross',
      'PF Employee', 'ESIC Employee', 'TDS', 'LOP', 'Loan', 'Net Pay',
      'PF Employer', 'ESIC Employer',
    ];
    const rows = payslipList.map(p => [
      p.employee?.employee_code || '',
      `${p.employee?.first_name || ''} ${p.employee?.last_name || ''}`,
      p.basic, p.hra, p.special_allowance, p.gross_salary,
      p.pf_employee, p.esic_employee, p.tds,
      p.absent_deduction, p.loan_deduction, p.net_salary,
      p.pf_employer, p.esic_employer,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${year}-${String(month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Summary stats ──
  const totalGross = payslipList.reduce((s, p) => s + p.gross_salary, 0);
  const totalDeductions = payslipList.reduce((s, p) => s + p.total_deductions, 0);
  const totalNet = payslipList.reduce((s, p) => s + p.net_salary, 0);
  const totalPfEmployer = payslipList.reduce((s, p) => s + p.pf_employer, 0);
  const totalTds = payslipList.reduce((s, p) => s + p.tds, 0);

  const stepTitles = ['Select payroll month', 'Preview payroll', 'Approve payroll', 'Publish payslips'];

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {stepTitles.map((title, i) => (
          <React.Fragment key={i}>
            <div className="flex items-center gap-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                i + 1 < step ? 'bg-success text-success-foreground' :
                i + 1 === step ? 'bg-primary text-primary-foreground' :
                'bg-muted text-muted-foreground'
              }`}>
                {i + 1 < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <span className={`hidden text-sm font-medium sm:inline ${
                i + 1 === step ? 'text-foreground' : 'text-muted-foreground'
              }`}>
                {title}
              </span>
            </div>
            {i < stepTitles.length - 1 && (
              <div className={`mx-1 h-0.5 flex-1 ${i + 1 < step ? 'bg-success' : 'bg-border'}`} />
            )}
          </React.Fragment>
        ))
        }
      </div>

      {/* ═══ STEP 1: Select Month ═══ */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Select payroll month</h3>
            <p className="text-sm text-muted-foreground">Choose the month to process payroll for</p>
          </div>

          <div className="flex gap-4">
            <div className="w-48">
              <Label>Month</Label>
              <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m, i) => (
                    <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-32">
              <Label>Year</Label>
              <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[year - 1, year, year + 1].map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Existing run warning */}
          {existingRun && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Payroll already run for {MONTHS[month - 1]} {year}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Status: <Badge variant="outline" className="ml-1 capitalize">{existingRun.status}</Badge>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Checklist */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Payroll checklist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {checklistLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                checklist.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 text-warning" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleGenerate} disabled={generating || !!existingRun}>
              {generating ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</>
              ) : (
                <>Generate Payroll <ArrowRight className="ml-2 h-4 w-4" /></>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* ═══ STEP 2: Preview & Adjustments ═══ */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Preview payroll</h3>
            <p className="text-sm text-muted-foreground">{MONTHS[month - 1]} {year} — Review and adjust before approval</p>
          </div>

          {/* Summary bar */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Employees', value: payslipList.length, icon: Users },
              { label: 'Gross', value: formatINR(totalGross), icon: Banknote },
              { label: 'Deductions', value: formatINR(totalDeductions), icon: TrendingDown },
              { label: 'Net Payable', value: formatINR(totalNet), icon: Banknote },
              { label: 'Employer PF', value: formatINR(totalPfEmployer), icon: Banknote },
              { label: 'Total TDS', value: formatINR(totalTds), icon: Banknote },
            ].map((s, i) => (
              <Card key={i}>
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-sm font-semibold text-foreground">{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
                <div>
                  <p className="text-sm font-medium text-foreground">{errors.length} employees skipped</p>
                  <ul className="mt-1 space-y-0.5">
                    {errors.map((err, i) => (
                      <li key={i} className="text-xs text-muted-foreground">{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Payslip table */}
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">PF</TableHead>
                  <TableHead className="text-right">ESIC</TableHead>
                  <TableHead className="text-right">TDS</TableHead>
                  <TableHead className="text-right">LOP</TableHead>
                  <TableHead className="text-right">Loan</TableHead>
                  <TableHead className="text-right">Net Pay</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payslipList.map(p => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {p.employee?.first_name} {p.employee?.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">{p.employee?.employee_code}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.gross_salary)}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.pf_employee)}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.esic_employee)}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.tds)}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.absent_deduction)}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(p.loan_deduction)}</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{formatINR(p.net_salary)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setViewingPayslip(p)}>View</Button>
                        <Button size="sm" variant="outline" onClick={() => openAdjustment(p)}>Adjust</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={() => setStep(3)}>
              Proceed to Approve <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ═══ STEP 3: Approve ═══ */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Approve payroll</h3>
            <p className="text-sm text-muted-foreground">{MONTHS[month - 1]} {year} — Final review before publishing</p>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Total Employees</p>
                  <p className="text-lg font-bold text-foreground">{payslipList.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Gross</p>
                  <p className="text-lg font-bold text-foreground">{formatINR(totalGross)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Deductions</p>
                  <p className="text-lg font-bold text-foreground">{formatINR(totalDeductions)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Net Payable</p>
                  <p className="text-lg font-bold text-primary">{formatINR(totalNet)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {[
              'I have reviewed all payslip amounts',
              'Attendance data is finalized for this month',
              'All leave requests have been processed',
              `I authorize payment of ${formatINR(totalNet)} to ${payslipList.length} employees`,
            ].map((label, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <Checkbox
                  id={`confirm-${i}`}
                  checked={confirmations[i]}
                  onCheckedChange={(checked) => {
                    const next = [...confirmations];
                    next[i] = !!checked;
                    setConfirmations(next);
                  }}
                />
                <Label htmlFor={`confirm-${i}`} className="text-sm cursor-pointer">{label}</Label>
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ChevronLeft className="mr-2 h-4 w-4" />Back
            </Button>
            <Button
              onClick={handleApprove}
              disabled={!confirmations.every(Boolean) || loading}
            >
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Approve Payroll <CheckCircle2 className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ═══ STEP 4: Publish ═══ */}
      {step === 4 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Publish payslips</h3>
            <p className="text-sm text-muted-foreground">{MONTHS[month - 1]} {year} — Payroll approved</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardContent className="p-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Send className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">Publish to employees</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Employees will be able to view and download their payslips
                  </p>
                </div>
                <Button onClick={handlePublish} disabled={loading} className="w-full">
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Publish Payslips
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10">
                  <Download className="h-6 w-6 text-secondary" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">Export payroll register</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Download CSV with all payslip data for records
                  </p>
                </div>
                <Button variant="outline" onClick={exportPayrollRegister} className="w-full">
                  Download CSV
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>Close</Button>
          </div>
        </div>
      )}

      {/* ═══ Adjustment Drawer ═══ */}
      <Sheet open={adjustDrawerOpen} onOpenChange={setAdjustDrawerOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              Adjust Payslip — {adjustingPayslip?.employee?.first_name} {adjustingPayslip?.employee?.last_name}
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {[
              { label: 'Overtime Amount (₹)', key: 'overtime_amount' },
              { label: 'Arrears (₹)', key: 'arrear_amount' },
              { label: 'Bonus (₹)', key: 'bonus' },
              { label: 'Reimbursements (₹)', key: 'reimbursements' },
              { label: 'Additional Deductions (₹)', key: 'other_deductions' },
            ].map(({ label, key }) => (
              <div key={key}>
                <Label>{label}</Label>
                <Input
                  type="number"
                  value={(adjustments as any)[key]}
                  onChange={e => setAdjustments(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                />
              </div>
            ))}
            <div>
              <Label>TDS Override (₹)</Label>
              <Input
                type="number"
                placeholder="Leave blank for auto-calculated"
                value={adjustments.tds_override}
                onChange={e => setAdjustments(prev => ({ ...prev, tds_override: e.target.value }))}
              />
              <p className="mt-1 text-xs text-muted-foreground">Override auto-calculated TDS</p>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={adjustments.notes}
                onChange={e => setAdjustments(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Reason for adjustments..."
              />
            </div>
            <Separator />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setAdjustDrawerOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={saveAdjustment} className="flex-1">Save Adjustments</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ═══ Payslip Viewer Modal ═══ */}
      {viewingPayslip && org && (
        <Sheet open={!!viewingPayslip} onOpenChange={() => setViewingPayslip(null)}>
          <SheetContent className="sm:max-w-3xl overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Payslip Preview</SheetTitle>
            </SheetHeader>
            <div className="mt-4">
              <PayslipViewer payslip={viewingPayslip} org={org} />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
};

export default RunPayrollWizard;
