import React from 'react';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { formatINR, numberToWords } from '@/lib/payrollCalculator';
import type { Payslip, Organization } from '@/types';

interface PayslipViewerProps {
  payslip: Payslip;
  org: Organization;
}

const PayslipViewer: React.FC<PayslipViewerProps> = ({ payslip, org }) => {
  const p = payslip;
  const emp = p.employee;

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const handlePrint = () => window.print();

  return (
    <div>
      {/* Action buttons — hidden on print */}
      <div className="mb-4 flex justify-end gap-2 print:hidden">
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" /> Print
        </Button>
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <FileDown className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>

      {/* A4-style payslip card */}
      <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-8 shadow-sm print:border-none print:shadow-none print:p-0">
        {/* Header */}
        <div className="text-center border-b border-border pb-4">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary font-display font-bold text-sm text-primary-foreground">
              W
            </div>
            <h1 className="text-xl font-bold text-foreground">{org.name}</h1>
          </div>
          {(org.address || org.city || org.state) && (
            <p className="text-xs text-muted-foreground">
              {[org.address, org.city, org.state, org.pincode].filter(Boolean).join(', ')}
            </p>
          )}
          {org.gstin && (
            <p className="text-xs text-muted-foreground">GSTIN: {org.gstin}</p>
          )}
          <div className="mt-3">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">── PAYSLIP ──</h2>
            <p className="text-sm text-muted-foreground">
              For the month of {MONTHS[p.month - 1]} {p.year}
            </p>
          </div>
        </div>

        {/* Employee info grid */}
        <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
          <div className="space-y-1">
            <InfoRow label="Employee Name" value={emp ? `${emp.first_name} ${emp.last_name}` : '—'} />
            <InfoRow label="Employee Code" value={emp?.employee_code || '—'} />
            <InfoRow label="PAN" value={emp?.pan || '—'} />
          </div>
          <div className="space-y-1">
            <InfoRow label="Bank Name" value={emp?.bank_name || '—'} />
            <InfoRow label="Account No" value={emp?.bank_account_no || '—'} />
            <InfoRow label="IFSC" value={emp?.bank_ifsc || '—'} />
          </div>
        </div>

        {/* Attendance row */}
        <div className="mt-3 flex gap-4 rounded-md bg-muted/50 px-4 py-2 text-xs">
          <span>Days in Month: <strong>{p.working_days}</strong></span>
          <span>Present: <strong>{p.days_present}</strong></span>
          <span>Leave: <strong>{p.days_leave}</strong></span>
          <span>Absent: <strong>{p.days_absent}</strong></span>
        </div>

        {/* Earnings & Deductions side by side */}
        <div className="mt-4 grid grid-cols-2 gap-4">
          {/* Earnings */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-success">Earnings</h3>
            <div className="space-y-1 text-sm">
              <SlipRow label="Basic Salary" amount={p.basic} />
              <SlipRow label="HRA" amount={p.hra} />
              <SlipRow label="Special Allowance" amount={p.special_allowance} />
              {p.overtime_amount > 0 && <SlipRow label="Overtime" amount={p.overtime_amount} />}
              {p.arrear_amount > 0 && <SlipRow label="Arrears" amount={p.arrear_amount} />}
              {p.bonus > 0 && <SlipRow label="Bonus" amount={p.bonus} />}
              {p.reimbursements > 0 && <SlipRow label="Reimbursements" amount={p.reimbursements} />}
              <div className="border-t border-border pt-1 mt-1">
                <SlipRow label="Gross Salary" amount={p.gross_salary} bold />
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-destructive">Deductions</h3>
            <div className="space-y-1 text-sm">
              <SlipRow label="PF (Employee)" amount={p.pf_employee} />
              <SlipRow label="ESIC" amount={p.esic_employee} />
              <SlipRow label="TDS" amount={p.tds} />
              {p.absent_deduction > 0 && <SlipRow label="LOP Deduction" amount={p.absent_deduction} />}
              {p.loan_deduction > 0 && <SlipRow label="Loan EMI" amount={p.loan_deduction} />}
              {p.advance_deduction > 0 && <SlipRow label="Advance" amount={p.advance_deduction} />}
              {p.other_deductions > 0 && <SlipRow label="Other" amount={p.other_deductions} />}
              <div className="border-t border-border pt-1 mt-1">
                <SlipRow label="Total Deductions" amount={p.total_deductions} bold />
              </div>
            </div>
          </div>
        </div>

        {/* Net Salary */}
        <div className="mt-4 rounded-lg bg-primary/5 border border-primary/20 p-4 text-center">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Net Salary</p>
          <p className="text-2xl font-bold text-primary">{formatINR(p.net_salary)}</p>
        </div>

        {/* Amount in words */}
        <div className="mt-3 rounded-md bg-muted/50 px-4 py-2">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium">Net Salary in Words:</span>{' '}
            {numberToWords(p.net_salary)}
          </p>
        </div>

        {/* Employer contributions */}
        <div className="mt-3 text-xs text-muted-foreground">
          <p className="font-medium">Employer Contributions (for reference):</p>
          <p>
            PF (Employer): {formatINR(p.pf_employer)} | ESIC (Employer): {formatINR(p.esic_employer)} |
            Total CTC: {formatINR(p.gross_salary + p.pf_employer + p.esic_employer)}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 border-t border-border pt-3 text-center">
          <p className="text-[10px] text-muted-foreground italic">
            This is a computer-generated payslip and does not require a signature.
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Helper Components ──────────────────────────────────────

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-foreground">{value}</span>
  </div>
);

const SlipRow: React.FC<{ label: string; amount: number; bold?: boolean }> = ({ label, amount, bold }) => (
  <div className="flex justify-between">
    <span className={bold ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{label}</span>
    <span className={bold ? 'font-semibold text-foreground' : 'text-foreground'}>{formatINR(amount)}</span>
  </div>
);

export default PayslipViewer;
