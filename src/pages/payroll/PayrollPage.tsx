import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Banknote, FileText, HandCoins, ShieldCheck, Settings, Loader2, Plus, Download, Eye, AlertTriangle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { usePayroll } from '@/hooks/usePayroll';
import { formatINR, calculateSalaryBreakdown } from '@/lib/payrollCalculator';
import type { PayrollRun, Payslip, EmployeeLoan } from '@/types';
import SalaryStructureBuilder from '@/components/payroll/SalaryStructureBuilder';
import RunPayrollWizard from '@/components/payroll/RunPayrollWizard';
import PayslipViewer from '@/components/payroll/PayslipViewer';
import EmployeePayslipsView from '@/components/payroll/EmployeePayslipsView';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const PayrollPage = () => {
  const { org, orgUser } = useAuth();
  const isHR = orgUser?.role && ['super_admin', 'hr_admin'].includes(orgUser.role);

  if (!isHR) {
    return (
      <AppShell>
        <EmployeePayslipsView />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <HRPayrollView />
    </AppShell>
  );
};

// ═══════════════════════════════════════════════════════════════
// HR PAYROLL VIEW — 5 TABS
// ═══════════════════════════════════════════════════════════════

const HRPayrollView: React.FC = () => {
  const { org, orgUser } = useAuth();
  const {
    payrollRuns, fetchPayrollRuns, fetchPayslips, publishPayslips,
    salaryStructures, fetchSalaryStructures,
    getEmployeeSalary, setEmployeeSalary,
    loans, fetchLoans, approveLoan,
    loading,
  } = usePayroll();

  const [showWizard, setShowWizard] = useState(false);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [runPayslips, setRunPayslips] = useState<Payslip[]>([]);
  const [viewingPayslip, setViewingPayslip] = useState<Payslip | null>(null);

  useEffect(() => {
    fetchPayrollRuns();
  }, [fetchPayrollRuns]);

  const openRunDetail = async (run: PayrollRun) => {
    setSelectedRun(run);
    const ps = await fetchPayslips(run.id);
    setRunPayslips(ps);
  };

  const handlePublish = async (run: PayrollRun) => {
    const { error } = await publishPayslips(run.id);
    if (error) { toast.error('Failed to publish'); return; }
    await supabase.from('payroll_runs')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', run.id);
    toast.success('Payslips published!');
    fetchPayrollRuns();
  };

  const exportCSV = (payslips: Payslip[]) => {
    const headers = ['Employee Code', 'Name', 'Basic', 'HRA', 'Special Allow', 'Gross', 'PF', 'ESIC', 'TDS', 'LOP', 'Loan', 'Net Pay'];
    const rows = payslips.map(p => [
      p.employee?.employee_code || '', `${p.employee?.first_name || ''} ${p.employee?.last_name || ''}`,
      p.basic, p.hra, p.special_allowance, p.gross_salary,
      p.pf_employee, p.esic_employee, p.tds, p.absent_deduction, p.loan_deduction, p.net_salary,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `payroll-register.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { variant: 'default' | 'secondary' | 'outline' | 'destructive'; label: string }> = {
      draft: { variant: 'secondary', label: 'Draft' },
      processing: { variant: 'outline', label: 'Processing' },
      approved: { variant: 'default', label: 'Approved' },
      paid: { variant: 'default', label: 'Published' },
    };
    const s = map[status] || { variant: 'secondary' as const, label: status };
    return <Badge variant={s.variant} className={status === 'paid' ? 'bg-success text-success-foreground' : status === 'approved' ? 'bg-secondary text-secondary-foreground' : ''}>{s.label}</Badge>;
  };

  return (
    <>
      <PageHeader title="Payroll" description="Process and manage payroll" />
      <Tabs defaultValue="runs" className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="runs" className="gap-1.5"><Banknote className="h-4 w-4" />Payroll Runs</TabsTrigger>
          <TabsTrigger value="salary" className="gap-1.5"><FileText className="h-4 w-4" />Salary Management</TabsTrigger>
          <TabsTrigger value="loans" className="gap-1.5"><HandCoins className="h-4 w-4" />Loans & Advances</TabsTrigger>
          <TabsTrigger value="compliance" className="gap-1.5"><ShieldCheck className="h-4 w-4" />Compliance</TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5"><Settings className="h-4 w-4" />Settings</TabsTrigger>
        </TabsList>

        {/* ── TAB 1: Payroll Runs ── */}
        <TabsContent value="runs" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Payroll Runs</h3>
            <Button onClick={() => setShowWizard(true)}><Plus className="mr-2 h-4 w-4" />Run Payroll</Button>
          </div>

          {loading ? <LoadingSpinner /> : payrollRuns.length === 0 ? (
            <EmptyState icon={Banknote} title="No payroll runs yet" description="Run your first payroll to get started" actionLabel="Run Payroll" onAction={() => setShowWizard(true)} />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month/Year</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net Pay</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payrollRuns.map(run => (
                    <TableRow key={run.id}>
                      <TableCell className="font-medium">{MONTHS[run.month - 1]} {run.year}</TableCell>
                      <TableCell className="text-right">{formatINR(run.total_gross || 0)}</TableCell>
                      <TableCell className="text-right">{formatINR(run.total_deductions || 0)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatINR(run.total_net || 0)}</TableCell>
                      <TableCell>{statusBadge(run.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openRunDetail(run)}><Eye className="h-4 w-4" /></Button>
                          {run.status === 'approved' && <Button size="sm" variant="outline" onClick={() => handlePublish(run)}>Publish</Button>}
                          {run.status === 'paid' && <Button size="sm" variant="ghost" onClick={async () => { const ps = await fetchPayslips(run.id); exportCSV(ps); }}><Download className="h-4 w-4" /></Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ── TAB 2: Salary Management ── */}
        <TabsContent value="salary" className="mt-4 space-y-6">
          <SalaryStructureBuilder />
          <Separator />
          <EmployeeSalarySection />
        </TabsContent>

        {/* ── TAB 3: Loans & Advances ── */}
        <TabsContent value="loans" className="mt-4">
          <LoansTab />
        </TabsContent>

        {/* ── TAB 4: Compliance ── */}
        <TabsContent value="compliance" className="mt-4">
          <ComplianceTab />
        </TabsContent>

        {/* ── TAB 5: Settings ── */}
        <TabsContent value="settings" className="mt-4">
          <PayrollSettingsTab />
        </TabsContent>
      </Tabs>

      {/* Run Payroll Wizard */}
      <Dialog open={showWizard} onOpenChange={setShowWizard}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Run Payroll</DialogTitle></DialogHeader>
          <RunPayrollWizard onClose={() => setShowWizard(false)} onComplete={() => { setShowWizard(false); fetchPayrollRuns(); }} />
        </DialogContent>
      </Dialog>

      {/* Run Detail Drawer */}
      <Sheet open={!!selectedRun} onOpenChange={() => setSelectedRun(null)}>
        <SheetContent className="sm:max-w-3xl overflow-y-auto">
          <SheetHeader><SheetTitle>{selectedRun && `${MONTHS[selectedRun.month - 1]} ${selectedRun.year}`} — Payslips</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net Pay</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runPayslips.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <p className="text-sm font-medium">{p.employee?.first_name} {p.employee?.last_name}</p>
                        <p className="text-xs text-muted-foreground">{p.employee?.employee_code}</p>
                      </TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.gross_salary)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.total_deductions)}</TableCell>
                      <TableCell className="text-right text-sm font-semibold">{formatINR(p.net_salary)}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" onClick={() => setViewingPayslip(p)}>View Payslip</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Payslip Viewer */}
      {viewingPayslip && org && (
        <Dialog open={!!viewingPayslip} onOpenChange={() => setViewingPayslip(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <PayslipViewer payslip={viewingPayslip} org={org} />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

// ═══════════════════════════════════════════════════════════════
// EMPLOYEE SALARY SECTION (Tab 2 — Section B)
// ═══════════════════════════════════════════════════════════════

const EmployeeSalarySection: React.FC = () => {
  const { org, orgUser } = useAuth();
  const { salaryStructures, fetchSalaryStructures, setEmployeeSalary } = usePayroll();
  const [empSalaries, setEmpSalaries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showSetSalary, setShowSetSalary] = useState(false);
  const [editingEmp, setEditingEmp] = useState<any>(null);
  const [formCTC, setFormCTC] = useState('');
  const [formStructure, setFormStructure] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [withoutSalaryCount, setWithoutSalaryCount] = useState(0);

  const loadData = useCallback(async () => {
    if (!org) return;
    setLoading(true);
    const { data } = await supabase
      .from('employee_salaries')
      .select(`*, employee:employees!employee_id(first_name, last_name, employee_code, department_id, departments(name), designations(title)), structure:salary_structures(name)`)
      .eq('org_id', org.id)
      .is('effective_to', null)
      .order('employee_id');
    setEmpSalaries(data || []);

    // Count employees without salary
    const { count: totalActive } = await supabase.from('employees').select('*', { count: 'exact', head: true }).eq('org_id', org.id).eq('employment_status', 'active');
    setWithoutSalaryCount(Math.max(0, (totalActive || 0) - (data?.length || 0)));

    await fetchSalaryStructures();
    setLoading(false);
  }, [org, fetchSalaryStructures]);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = empSalaries.filter(s => {
    if (!search) return true;
    const name = `${s.employee?.first_name} ${s.employee?.last_name} ${s.employee?.employee_code}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const breakdown = formCTC ? calculateSalaryBreakdown(parseFloat(formCTC)) : null;

  const handleSave = async () => {
    if (!editingEmp || !orgUser?.employee_id) return;
    const { error } = await setEmployeeSalary(
      editingEmp.employee_id || editingEmp.id,
      parseFloat(formCTC),
      formStructure,
      formDate,
      orgUser.employee_id
    );
    if (error) { toast.error(error.message); return; }
    toast.success('Salary updated');
    setShowSetSalary(false);
    loadData();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Employee Salaries</h3>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      {withoutSalaryCount > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <span className="text-sm text-foreground">{withoutSalaryCount} employees have no salary defined — they will be skipped in payroll</span>
        </div>
      )}

      {loading ? <LoadingSpinner /> : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Structure</TableHead>
                <TableHead className="text-right">Annual CTC</TableHead>
                <TableHead className="text-right">Monthly Net</TableHead>
                <TableHead>Effective From</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(s => {
                const bd = calculateSalaryBreakdown(s.ctc_annual);
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{s.employee?.first_name} {s.employee?.last_name}</p>
                      <p className="text-xs text-muted-foreground">{s.employee?.employee_code}</p>
                    </TableCell>
                    <TableCell className="text-sm">{s.employee?.departments?.name || '—'}</TableCell>
                    <TableCell className="text-sm">{s.structure?.name || '—'}</TableCell>
                    <TableCell className="text-right text-sm">{formatINR(s.ctc_annual)}</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{formatINR(bd.net_salary)}</TableCell>
                    <TableCell className="text-sm">{s.effective_from}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => {
                        setEditingEmp(s);
                        setFormCTC(String(s.ctc_annual));
                        setFormStructure(s.structure_id || '');
                        setFormDate(new Date().toISOString().split('T')[0]);
                        setShowSetSalary(true);
                      }}>Set Salary</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Set Salary Modal */}
      <Dialog open={showSetSalary} onOpenChange={setShowSetSalary}>
        <DialogContent>
          <DialogHeader><DialogTitle>Set Salary — {editingEmp?.employee?.first_name} {editingEmp?.employee?.last_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Salary Structure</Label>
              <Select value={formStructure} onValueChange={setFormStructure}>
                <SelectTrigger><SelectValue placeholder="Select structure" /></SelectTrigger>
                <SelectContent>
                  {salaryStructures.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Annual CTC (₹)</Label>
              <Input type="number" value={formCTC} onChange={e => setFormCTC(e.target.value)} placeholder="600000" />
            </div>
            <div>
              <Label>Effective From</Label>
              <Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
            </div>
            {breakdown && (
              <Card>
                <CardContent className="p-4 text-sm space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Monthly Gross</span><span>{formatINR(breakdown.gross_salary)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Basic</span><span>{formatINR(breakdown.basic)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">HRA</span><span>{formatINR(breakdown.hra)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">PF (Employee)</span><span>{formatINR(breakdown.pf_employee)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">TDS</span><span>{formatINR(breakdown.tds_monthly)}</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Net Salary</span><span className="text-primary">{formatINR(breakdown.net_salary)}</span></div>
                </CardContent>
              </Card>
            )}
            <Button onClick={handleSave} className="w-full">Save Salary</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// LOANS TAB (Tab 3)
// ═══════════════════════════════════════════════════════════════

const LoansTab: React.FC = () => {
  const { org, orgUser } = useAuth();
  const { loans, fetchLoans, approveLoan } = usePayroll();
  const [loading, setLoading] = useState(false);
  const [showAddLoan, setShowAddLoan] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);

  // Add loan form
  const [loanForm, setLoanForm] = useState({
    employee_id: '', loan_type: 'salary_advance', total_amount: '',
    emi_amount: '', emi_months: '', disbursed_on: new Date().toISOString().split('T')[0], reason: '',
  });

  const load = useCallback(async () => {
    if (!org) return;
    setLoading(true);
    await fetchLoans();
    const { data } = await supabase.from('employees').select('id, first_name, last_name, employee_code')
      .eq('org_id', org.id).eq('employment_status', 'active').order('first_name');
    setEmployees(data || []);
    setLoading(false);
  }, [org, fetchLoans]);

  useEffect(() => { load(); }, [load]);

  const pendingLoans = loans.filter(l => l.status === 'pending');
  const activeLoans = loans.filter(l => l.status !== 'pending');

  const handleApprove = async (loanId: string) => {
    if (!orgUser?.employee_id) return;
    const { error } = await approveLoan(loanId, orgUser.employee_id);
    if (error) { toast.error(error.message); return; }
    toast.success('Loan approved');
    fetchLoans();
  };

  const handleReject = async (loanId: string) => {
    if (!org) return;
    await supabase.from('employee_loans').update({ status: 'rejected' }).eq('id', loanId).eq('org_id', org.id);
    toast.success('Loan rejected');
    fetchLoans();
  };

  const handleAddLoan = async () => {
    if (!org || !loanForm.employee_id || !loanForm.total_amount) return;
    const total = parseFloat(loanForm.total_amount);
    const emi = loanForm.emi_amount ? parseFloat(loanForm.emi_amount) : total;
    const months = loanForm.emi_months ? parseInt(loanForm.emi_months) : 1;

    const { error } = await supabase.from('employee_loans').insert({
      org_id: org.id,
      employee_id: loanForm.employee_id,
      loan_type: loanForm.loan_type,
      total_amount: total,
      disbursed_amount: total,
      emi_amount: emi,
      emi_months: months,
      disbursed_on: loanForm.disbursed_on,
      reason: loanForm.reason,
      status: 'active',
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Loan added');
    setShowAddLoan(false);
    setLoanForm({ employee_id: '', loan_type: 'salary_advance', total_amount: '', emi_amount: '', emi_months: '', disbursed_on: new Date().toISOString().split('T')[0], reason: '' });
    fetchLoans();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Loans & Advances</h3>
        <Button onClick={() => setShowAddLoan(true)}><Plus className="mr-2 h-4 w-4" />Add Loan</Button>
      </div>

      {/* Pending approvals */}
      {pendingLoans.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Pending Approvals</h4>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingLoans.map(loan => (
              <Card key={loan.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-foreground">{loan.employee?.first_name} {loan.employee?.last_name}</p>
                      <p className="text-xs text-muted-foreground">{loan.employee?.employee_code} • {loan.loan_type?.replace('_', ' ')}</p>
                      <p className="mt-1 text-lg font-bold text-foreground">{formatINR(loan.total_amount)}</p>
                      {loan.reason && <p className="mt-1 text-xs text-muted-foreground">{loan.reason}</p>}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleApprove(loan.id)}>Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => handleReject(loan.id)}>Reject</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active loans table */}
      {loading ? <LoadingSpinner /> : activeLoans.length === 0 ? (
        <EmptyState icon={HandCoins} title="No loans" description="No active loans or advances" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-right">EMI</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeLoans.map(loan => (
                <TableRow key={loan.id}>
                  <TableCell>
                    <p className="text-sm font-medium">{loan.employee?.first_name} {loan.employee?.last_name}</p>
                    <p className="text-xs text-muted-foreground">{loan.employee?.employee_code}</p>
                  </TableCell>
                  <TableCell className="text-sm capitalize">{loan.loan_type?.replace('_', ' ')}</TableCell>
                  <TableCell className="text-right text-sm">{formatINR(loan.total_amount)}</TableCell>
                  <TableCell className="text-right text-sm">{formatINR(loan.outstanding_amount || 0)}</TableCell>
                  <TableCell className="text-right text-sm">{formatINR(loan.emi_amount || 0)}</TableCell>
                  <TableCell><Badge variant={loan.status === 'active' ? 'default' : 'secondary'} className="capitalize">{loan.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add Loan Modal */}
      <Dialog open={showAddLoan} onOpenChange={setShowAddLoan}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Loan / Advance</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Employee*</Label>
              <Select value={loanForm.employee_id} onValueChange={v => setLoanForm(p => ({ ...p, employee_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name} ({e.employee_code})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Loan Type*</Label>
              <Select value={loanForm.loan_type} onValueChange={v => setLoanForm(p => ({ ...p, loan_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="salary_advance">Salary Advance</SelectItem>
                  <SelectItem value="personal_loan">Personal Loan</SelectItem>
                  <SelectItem value="vehicle_loan">Vehicle Loan</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Total Amount* (₹)</Label>
              <Input type="number" value={loanForm.total_amount} onChange={e => setLoanForm(p => ({ ...p, total_amount: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>EMI Amount (₹)</Label>
                <Input type="number" value={loanForm.emi_amount} onChange={e => setLoanForm(p => ({ ...p, emi_amount: e.target.value }))} placeholder="Full if blank" />
              </div>
              <div>
                <Label>EMI Months</Label>
                <Input type="number" value={loanForm.emi_months} onChange={e => setLoanForm(p => ({ ...p, emi_months: e.target.value }))} placeholder="1" />
              </div>
            </div>
            <div>
              <Label>Disbursement Date</Label>
              <Input type="date" value={loanForm.disbursed_on} onChange={e => setLoanForm(p => ({ ...p, disbursed_on: e.target.value }))} />
            </div>
            <div>
              <Label>Reason</Label>
              <Textarea value={loanForm.reason} onChange={e => setLoanForm(p => ({ ...p, reason: e.target.value }))} />
            </div>
            <Button onClick={handleAddLoan} className="w-full">Add Loan</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// COMPLIANCE TAB (Tab 4)
// ═══════════════════════════════════════════════════════════════

const ComplianceTab: React.FC = () => {
  const { org } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<'pf' | 'esic' | 'tds'>('pf');

  const load = useCallback(async () => {
    if (!org) return;
    setLoading(true);
    const { data } = await supabase
      .from('payslips')
      .select(`employee_id, pf_employee, pf_employer, esic_employee, esic_employer, tds, basic, gross_salary, employee:employees!employee_id(first_name, last_name, employee_code, pan, uan, esic_number)`)
      .eq('org_id', org.id)
      .eq('month', month)
      .eq('year', year);
    setPayslips(data || []);
    setLoading(false);
  }, [org, month, year]);

  useEffect(() => { load(); }, [load]);

  const exportCSV = (headers: string[], rows: any[][]) => {
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${report}-report-${year}-${month}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>{[year - 1, year, year + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex gap-1">
          {(['pf', 'esic', 'tds'] as const).map(r => (
            <Button key={r} size="sm" variant={report === r ? 'default' : 'outline'} onClick={() => setReport(r)} className="uppercase">{r}</Button>
          ))}
        </div>
      </div>

      {loading ? <LoadingSpinner /> : payslips.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No data" description={`No payslips found for ${MONTHS[month - 1]} ${year}`} />
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => {
              if (report === 'pf') {
                exportCSV(['Employee', 'UAN', 'Basic', 'PF Employee', 'PF Employer', 'Total PF'],
                  payslips.map(p => [p.employee?.employee_code, p.employee?.uan || '', p.basic, p.pf_employee, p.pf_employer, p.pf_employee + p.pf_employer]));
              } else if (report === 'esic') {
                exportCSV(['Employee', 'ESIC No', 'Gross', 'ESIC Employee', 'ESIC Employer', 'Total'],
                  payslips.map(p => [p.employee?.employee_code, p.employee?.esic_number || '', p.gross_salary, p.esic_employee, p.esic_employer, p.esic_employee + p.esic_employer]));
              } else {
                exportCSV(['Employee', 'PAN', 'Gross Annual (proj)', 'TDS Monthly', 'TDS Annual (proj)'],
                  payslips.map(p => [p.employee?.employee_code, p.employee?.pan || '', p.gross_salary * 12, p.tds, p.tds * 12]));
              }
            }}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  {report === 'pf' && <><TableHead>UAN</TableHead><TableHead className="text-right">Basic</TableHead><TableHead className="text-right">PF Employee</TableHead><TableHead className="text-right">PF Employer</TableHead><TableHead className="text-right">Total PF</TableHead></>}
                  {report === 'esic' && <><TableHead>ESIC No</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">ESIC Employee</TableHead><TableHead className="text-right">ESIC Employer</TableHead><TableHead className="text-right">Total</TableHead></>}
                  {report === 'tds' && <><TableHead>PAN</TableHead><TableHead className="text-right">Gross (Annual)</TableHead><TableHead className="text-right">TDS Monthly</TableHead><TableHead className="text-right">TDS Annual</TableHead></>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {payslips.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <p className="text-sm font-medium">{p.employee?.first_name} {p.employee?.last_name}</p>
                      <p className="text-xs text-muted-foreground">{p.employee?.employee_code}</p>
                    </TableCell>
                    {report === 'pf' && <>
                      <TableCell className="text-sm">{p.employee?.uan || '—'}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.basic)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.pf_employee)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.pf_employer)}</TableCell>
                      <TableCell className="text-right text-sm font-semibold">{formatINR(p.pf_employee + p.pf_employer)}</TableCell>
                    </>}
                    {report === 'esic' && <>
                      <TableCell className="text-sm">{p.employee?.esic_number || '—'}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.gross_salary)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.esic_employee)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.esic_employer)}</TableCell>
                      <TableCell className="text-right text-sm font-semibold">{formatINR(p.esic_employee + p.esic_employer)}</TableCell>
                    </>}
                    {report === 'tds' && <>
                      <TableCell className="text-sm">{p.employee?.pan || '—'}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.gross_salary * 12)}</TableCell>
                      <TableCell className="text-right text-sm">{formatINR(p.tds)}</TableCell>
                      <TableCell className="text-right text-sm font-semibold">{formatINR(p.tds * 12)}</TableCell>
                    </>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAYROLL SETTINGS TAB (Tab 5)
// ═══════════════════════════════════════════════════════════════

const PayrollSettingsTab: React.FC = () => {
  const { org } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!org) return;
    setLoading(true);
    supabase.from('org_settings').select('*').eq('org_id', org.id).single()
      .then(({ data }) => { setSettings(data); setLoading(false); });
  }, [org]);

  const handleSave = async () => {
    if (!org || !settings) return;
    setSaving(true);
    const { error } = await supabase.from('org_settings').update({
      payroll_run_day: settings.payroll_run_day,
    }).eq('org_id', org.id);
    if (error) toast.error(error.message);
    else toast.success('Settings saved');
    setSaving(false);
  };

  if (loading || !settings) return <LoadingSpinner />;

  return (
    <div className="max-w-lg space-y-6">
      <h3 className="text-lg font-semibold text-foreground">Payroll Settings</h3>
      <div className="space-y-4">
        <div>
          <Label>Payroll Run Day (1–28)</Label>
          <Input type="number" min={1} max={28} value={settings.payroll_run_day || 1}
            onChange={e => setSettings((s: any) => ({ ...s, payroll_run_day: parseInt(e.target.value) || 1 }))} />
          <p className="mt-1 text-xs text-muted-foreground">Day of the month when payroll is typically processed</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default PayrollPage;
