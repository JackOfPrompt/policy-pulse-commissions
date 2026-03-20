// ─────────────────────────────────────────────────────────────
// INDIAN PAYROLL CALCULATION ENGINE
// Rules:
//   Basic = 40-50% of CTC (configurable, default 40%)
//   HRA = 40% of Basic (non-metro) or 50% (metro)
//   Special Allowance = Gross - Basic - HRA - Other allowances
//   PF (Employee) = 12% of Basic (capped at ₹1,800/mo if basic > ₹15,000)
//   PF (Employer) = 12% of Basic (same cap)
//   ESIC (Employee) = 0.75% of Gross (only if gross ≤ ₹21,000)
//   ESIC (Employer) = 3.25% of Gross (only if gross ≤ ₹21,000)
//   TDS = Based on annual taxable income slabs (new tax regime FY 2025-26)
// ─────────────────────────────────────────────────────────────

export interface SalaryBreakdown {
  ctc_monthly: number;
  basic: number;
  hra: number;
  special_allowance: number;
  gross_salary: number;
  pf_employee: number;
  pf_employer: number;
  esic_employee: number;
  esic_employer: number;
  tds_monthly: number;
  total_deductions: number;
  net_salary: number;
  total_ctc: number; // gross + employer PF + employer ESIC
}

export interface PayrollAdjustments {
  working_days: number;
  days_present: number;
  days_paid_leave: number;
  days_absent: number;
  overtime_amount?: number;
  arrear_amount?: number;
  bonus?: number;
  reimbursements?: number;
  loan_deduction?: number;
  advance_deduction?: number;
  other_deductions?: number;
  tds_override?: number; // manual TDS override by HR
}

// ─── STEP 1: Calculate base salary breakdown from annual CTC ───
export function calculateSalaryBreakdown(
  ctcAnnual: number,
  isMetro: boolean = false,
  basicPercent: number = 40
): SalaryBreakdown {
  const ctcMonthly = Math.round(ctcAnnual / 12);

  const basic = Math.round(ctcMonthly * (basicPercent / 100));
  const hra = Math.round(basic * (isMetro ? 0.5 : 0.4));
  const specialAllowance = ctcMonthly - basic - hra;
  const grossSalary = basic + hra + specialAllowance;

  // PF Employee: 12% of basic, capped at ₹1,800 if basic > ₹15,000
  const pfEmployee = basic <= 15000 ? Math.round(basic * 0.12) : 1800;
  const pfEmployer = pfEmployee;

  // ESIC: only if gross ≤ ₹21,000/month
  const esicEmployee = grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0;
  const esicEmployer = grossSalary <= 21000 ? Math.round(grossSalary * 0.0325) : 0;

  const tdsMonthly = calculateMonthlyTDS(ctcAnnual, pfEmployee * 12);

  const totalDeductions = pfEmployee + esicEmployee + tdsMonthly;
  const netSalary = grossSalary - totalDeductions;

  return {
    ctc_monthly: ctcMonthly,
    basic,
    hra,
    special_allowance: specialAllowance,
    gross_salary: grossSalary,
    pf_employee: pfEmployee,
    pf_employer: pfEmployer,
    esic_employee: esicEmployee,
    esic_employer: esicEmployer,
    tds_monthly: tdsMonthly,
    total_deductions: totalDeductions,
    net_salary: netSalary,
    total_ctc: grossSalary + pfEmployer + esicEmployer,
  };
}

// ─── STEP 2: Apply attendance-based proration ───
export function applyAttendanceProration(
  base: SalaryBreakdown,
  adjustments: PayrollAdjustments
): {
  prorated: SalaryBreakdown;
  absent_deduction: number;
  per_day_salary: number;
} {
  const { working_days, days_present, days_paid_leave, days_absent } = adjustments;
  const paidDays = days_present + days_paid_leave;

  const perDaySalary = working_days > 0 ? Math.round(base.gross_salary / working_days) : 0;
  const absentDeduction = days_absent > 0 ? Math.round(perDaySalary * days_absent) : 0;

  const ratio = working_days > 0 ? paidDays / working_days : 1;
  const proratedGross = Math.round(base.gross_salary * ratio);
  const proratedBasic = Math.round(base.basic * ratio);
  const proratedHra = Math.round(base.hra * ratio);
  const proratedSpecial = proratedGross - proratedBasic - proratedHra;

  const proratedPfEmployee = proratedBasic <= 15000 ? Math.round(proratedBasic * 0.12) : 1800;
  const proratedEsicEmployee = proratedGross <= 21000 ? Math.round(proratedGross * 0.0075) : 0;
  const proratedPfEmployer = proratedPfEmployee;
  const proratedEsicEmployer = proratedGross <= 21000 ? Math.round(proratedGross * 0.0325) : 0;

  const prorated: SalaryBreakdown = {
    ...base,
    basic: proratedBasic,
    hra: proratedHra,
    special_allowance: proratedSpecial,
    gross_salary: proratedGross,
    pf_employee: proratedPfEmployee,
    pf_employer: proratedPfEmployer,
    esic_employee: proratedEsicEmployee,
    esic_employer: proratedEsicEmployer,
    total_deductions: proratedPfEmployee + proratedEsicEmployee + base.tds_monthly,
    net_salary: proratedGross - proratedPfEmployee - proratedEsicEmployee - base.tds_monthly,
    total_ctc: proratedGross + proratedPfEmployer + proratedEsicEmployer,
  };

  return { prorated, absent_deduction: absentDeduction, per_day_salary: perDaySalary };
}

// ─── STEP 3: Apply additional adjustments ───
export function applyAdjustments(
  prorated: SalaryBreakdown,
  adjustments: PayrollAdjustments,
  absentDeduction: number
): {
  final_gross: number;
  final_deductions: number;
  final_net: number;
  breakdown: Record<string, number>;
} {
  const {
    overtime_amount = 0,
    arrear_amount = 0,
    bonus = 0,
    reimbursements = 0,
    loan_deduction = 0,
    advance_deduction = 0,
    other_deductions = 0,
    tds_override,
  } = adjustments;

  const tds = tds_override !== undefined ? tds_override : prorated.tds_monthly;

  const finalGross =
    prorated.gross_salary + overtime_amount + arrear_amount + bonus + reimbursements;

  const finalDeductions =
    prorated.pf_employee +
    prorated.esic_employee +
    tds +
    absentDeduction +
    loan_deduction +
    advance_deduction +
    other_deductions;

  const finalNet = finalGross - finalDeductions;

  return {
    final_gross: finalGross,
    final_deductions: finalDeductions,
    final_net: Math.max(0, finalNet),
    breakdown: {
      basic: prorated.basic,
      hra: prorated.hra,
      special_allowance: prorated.special_allowance,
      overtime_amount,
      arrear_amount,
      bonus,
      reimbursements,
      gross_salary: finalGross,
      pf_employee: prorated.pf_employee,
      pf_employer: prorated.pf_employer,
      esic_employee: prorated.esic_employee,
      esic_employer: prorated.esic_employer,
      tds,
      absent_deduction: absentDeduction,
      loan_deduction,
      advance_deduction,
      other_deductions,
      total_deductions: finalDeductions,
      net_salary: Math.max(0, finalNet),
    },
  };
}

// ─── TDS CALCULATION (New Tax Regime FY 2025-26) ───
export function calculateMonthlyTDS(annualCTC: number, annualPFDeduction: number): number {
  const standardDeduction = 75000;
  const taxableIncome = Math.max(0, annualCTC - standardDeduction - annualPFDeduction);

  if (taxableIncome <= 700000) return 0; // full rebate u/s 87A

  let tax = 0;
  if (taxableIncome > 300000) tax += Math.min(taxableIncome - 300000, 400000) * 0.05;
  if (taxableIncome > 700000) tax += Math.min(taxableIncome - 700000, 300000) * 0.1;
  if (taxableIncome > 1000000) tax += Math.min(taxableIncome - 1000000, 200000) * 0.15;
  if (taxableIncome > 1200000) tax += Math.min(taxableIncome - 1200000, 300000) * 0.2;
  if (taxableIncome > 1500000) tax += (taxableIncome - 1500000) * 0.3;

  // Health & Education cess: 4%
  tax = tax * 1.04;

  return Math.round(tax / 12);
}

// ─── CURRENCY FORMATTER ───
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── NUMBER TO WORDS (for payslip) ───
export function numberToWords(amount: number): string {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (amount === 0) return 'Zero Rupees Only';

  function convert(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  }

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  let result = convert(rupees) + ' Rupees';
  if (paise > 0) result += ' and ' + convert(paise) + ' Paise';
  return result + ' Only';
}
