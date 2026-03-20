export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry?: string;
  gstin?: string;
  pan?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  plan_id?: string;
  status: 'trial' | 'active' | 'suspended' | 'cancelled';
  trial_ends_at?: string;
  created_at: string;
}

export interface OrgUser {
  id: string;
  org_id: string;
  user_id: string;
  employee_id?: string;
  role: 'super_admin' | 'hr_admin' | 'manager' | 'employee';
  is_active: boolean;
}

export interface Employee {
  id: string;
  org_id: string;
  user_id?: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  blood_group?: string;
  department_id?: string;
  designation_id?: string;
  manager_id?: string;
  employment_type: 'full_time' | 'part_time' | 'contract' | 'intern';
  employment_status: 'active' | 'on_notice' | 'terminated' | 'resigned' | 'absconded';
  date_of_joining: string;
  probation_status?: 'on_probation' | 'confirmed' | 'extended';
  work_location?: string;
  profile_photo_url?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  notice_period_days?: number;
  pan?: string;
  bank_name?: string;
  bank_account_no?: string;
  bank_ifsc?: string;
  created_at: string;
}

export interface Department {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  parent_id?: string;
}

export interface Designation {
  id: string;
  org_id: string;
  title: string;
  level?: number;
}

export interface AttendanceLocation {
  id: string;
  org_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  is_active: boolean;
  created_at: string;
}

export interface AttendanceLog {
  id: string;
  org_id: string;
  employee_id: string;
  date: string;
  punch_in_time?: string;
  punch_in_lat?: number;
  punch_in_lng?: number;
  punch_in_location?: string;
  punch_out_time?: string;
  punch_out_lat?: number;
  punch_out_lng?: number;
  punch_out_location?: string;
  total_hours?: number;
  status: 'present' | 'absent' | 'half_day' | 'late' | 'on_leave' | 'holiday' | 'weekend';
  is_regularized: boolean;
  regularized_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  // joined fields
  employee?: Pick<Employee, 'id' | 'first_name' | 'last_name' | 'employee_code' | 'profile_photo_url'>;
  location?: AttendanceLocation;
}

export interface AttendanceSummary {
  employee_id: string;
  month: number;
  year: number;
  working_days: number;
  present: number;
  absent: number;
  half_day: number;
  late: number;
  on_leave: number;
  holidays: number;
  weekends: number;
  total_hours: number;
  attendance_percentage: number;
}

export interface PunchStatus {
  isPunchedIn: boolean;
  todayLog?: AttendanceLog;
  canPunchIn: boolean;
  canPunchOut: boolean;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface LeaveType {
  id: string;
  org_id: string;
  name: string;
  code: string;
  days_per_year: number;
  is_paid: boolean;
  carry_forward: boolean;
  max_carry_forward: number;
  requires_document: boolean;
  applicable_gender: 'all' | 'male' | 'female';
  min_days: number;
  max_days?: number;
}

export interface LeaveBalance {
  id: string;
  org_id: string;
  employee_id: string;
  leave_type_id: string;
  year: number;
  allocated: number;
  used: number;
  carried_forward: number;
  balance: number;
  leave_type?: LeaveType;
}

export interface LeaveRequest {
  id: string;
  org_id: string;
  employee_id: string;
  leave_type_id: string;
  from_date: string;
  to_date: string;
  days_requested: number;
  half_day_session?: 'morning' | 'afternoon';
  comp_off_attendance_id?: string;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'withdrawn';
  applied_on: string;
  actioned_by?: string;
  actioned_on?: string;
  rejection_note?: string;
  document_url?: string;
  notified_manager: boolean;
  sandwich_rule_applied: boolean;
  sandwich_days_added: number;
  employee?: Pick<Employee, 'id' | 'first_name' | 'last_name' | 'employee_code'>;
  leave_type?: LeaveType;
  actioned_by_employee?: Pick<Employee, 'first_name' | 'last_name'>;
}

export interface Holiday {
  id: string;
  org_id: string;
  name: string;
  date: string;
  type: 'national' | 'regional' | 'optional';
}

export interface LeaveApplyForm {
  leave_type_id: string;
  from_date: string;
  to_date: string;
  is_half_day: boolean;
  half_day_session?: 'morning' | 'afternoon';
  reason: string;
  document?: File;
}

export interface Announcement {
  id: string;
  org_id: string;
  title: string;
  body: string;
  type: 'general' | 'policy' | 'event' | 'urgent' | 'birthday' | 'work_anniversary';
  audience: 'all' | 'department' | 'designation' | 'individual';
  department_id?: string;
  designation_id?: string;
  employee_id?: string;
  is_pinned: boolean;
  attachment_url?: string;
  published_at: string;
  expires_at?: string;
  created_by?: string;
  created_at: string;
  creator?: Pick<Employee, 'first_name' | 'last_name' | 'profile_photo_url'>;
  department?: Pick<Department, 'name'>;
  designation?: Pick<Designation, 'title'>;
  read_count?: number;
  is_read?: boolean;
}

export interface AnnouncementRead {
  id: string;
  org_id: string;
  announcement_id: string;
  employee_id: string;
  read_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  rate_per_day: number;
  min_billing_amount: number;
  max_employees?: number;
  features: Record<string, boolean>;
}

// ── Payroll Types ────────────────────────────────────────────

export interface SalaryStructure {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  components?: SalaryComponent[];
}

export interface SalaryComponent {
  id: string;
  org_id: string;
  structure_id: string;
  name: string;
  type: 'earning' | 'deduction' | 'employer_contribution';
  calculation_type: 'fixed' | 'percentage_of_basic' | 'percentage_of_ctc' | 'percentage_of_gross';
  value: number;
  is_taxable: boolean;
  display_order: number;
  created_at: string;
}

export interface EmployeeSalary {
  id: string;
  org_id: string;
  employee_id: string;
  structure_id?: string;
  ctc_annual: number;
  effective_from: string;
  effective_to?: string;
  created_by?: string;
  created_at: string;
  structure?: SalaryStructure;
}

export interface PayrollRun {
  id: string;
  org_id: string;
  month: number;
  year: number;
  status: 'draft' | 'processing' | 'approved' | 'paid';
  total_gross: number;
  total_deductions: number;
  total_net: number;
  total_employer_pf: number;
  total_tds: number;
  run_by?: string;
  approved_by?: string;
  approved_at?: string;
  paid_at?: string;
  notes?: string;
  created_at: string;
}

export interface Payslip {
  id: string;
  org_id: string;
  payroll_run_id: string;
  employee_id: string;
  month: number;
  year: number;
  working_days: number;
  days_present: number;
  days_leave: number;
  days_absent: number;
  days_paid_leave: number;
  basic: number;
  hra: number;
  special_allowance: number;
  other_earnings: number;
  overtime_amount: number;
  arrear_amount: number;
  bonus: number;
  reimbursements: number;
  gross_salary: number;
  pf_employee: number;
  esic_employee: number;
  tds: number;
  loan_deduction: number;
  advance_deduction: number;
  other_deductions: number;
  absent_deduction: number;
  total_deductions: number;
  pf_employer: number;
  esic_employer: number;
  net_salary: number;
  pdf_url?: string;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  employee?: Pick<Employee,
    'id' | 'first_name' | 'last_name' | 'employee_code' |
    'pan' | 'bank_name' | 'bank_account_no' | 'bank_ifsc' |
    'profile_photo_url'
  >;
}

export interface PayslipCalculation {
  employee_id: string;
  ctc_annual: number;
  ctc_monthly: number;
  basic: number;
  hra: number;
  special_allowance: number;
  gross_salary: number;
  pf_employee: number;
  esic_employee: number;
  tds_monthly: number;
  pf_employer: number;
  esic_employer: number;
  absent_deduction: number;
  loan_deduction: number;
  total_deductions: number;
  net_salary: number;
  working_days: number;
  days_present: number;
  days_absent: number;
  days_paid_leave: number;
}

export interface EmployeeLoan {
  id: string;
  org_id: string;
  employee_id: string;
  loan_type: 'salary_advance' | 'personal_loan' | 'vehicle_loan' | 'other';
  total_amount: number;
  disbursed_amount: number;
  outstanding_amount: number;
  emi_amount?: number;
  emi_months?: number;
  disbursed_on?: string;
  status: 'pending' | 'approved' | 'active' | 'closed' | 'rejected';
  approved_by?: string;
  reason?: string;
  created_at: string;
  employee?: Pick<Employee, 'first_name' | 'last_name' | 'employee_code'>;
}

// ── Asset Types ─────────────────────────────────────────────

export interface AssetType {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Asset {
  id: string;
  org_id: string;
  asset_type_id: string;
  asset_code: string;
  brand?: string;
  model?: string;
  serial_number?: string;
  purchase_date?: string;
  purchase_price?: number;
  warranty_expiry?: string;
  condition: 'new' | 'good' | 'fair' | 'damaged' | 'retired';
  status: 'available' | 'assigned' | 'under_repair' | 'retired';
  notes?: string;
  created_at: string;
  updated_at: string;
  // joined
  asset_type?: AssetType;
  current_assignment?: AssetAssignment;
}

export interface AssetAssignment {
  id: string;
  org_id: string;
  asset_id: string;
  employee_id: string;
  assigned_by?: string;
  assigned_on: string;
  returned_on?: string;
  condition_at_assign?: string;
  condition_at_return?: string;
  acknowledgement_signed: boolean;
  notes?: string;
  created_at: string;
  // joined
  employee?: Pick<Employee, 'id' | 'first_name' | 'last_name' | 'employee_code' | 'profile_photo_url'>;
  asset?: Asset;
  assigned_by_employee?: Pick<Employee, 'first_name' | 'last_name'>;
}

// ── Performance & OKR Types ─────────────────────────────────

export interface PerformanceCycle {
  id: string;
  org_id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: 'active' | 'closed' | 'archived';
  created_at: string;
}

export interface Goal {
  id: string;
  org_id: string;
  cycle_id?: string;
  employee_id: string;
  title: string;
  description?: string;
  weightage: number;
  target?: string;
  progress: number; // 0–100
  status: 'on_track' | 'at_risk' | 'completed' | 'cancelled';
  created_by?: string;
  created_at: string;
  updated_at: string;
  // joined
  employee?: Pick<Employee, 'id' | 'first_name' | 'last_name' | 'employee_code' | 'profile_photo_url'>;
  cycle?: PerformanceCycle;
}

export interface PerformanceReview {
  id: string;
  org_id: string;
  cycle_id?: string;
  employee_id: string;
  reviewer_id: string;
  review_type: 'self' | 'manager' | 'peer' | '360';
  self_rating?: number; // 1.0–5.0
  manager_rating?: number;
  final_rating?: number;
  self_comments?: string;
  manager_comments?: string;
  strengths?: string;
  improvement_areas?: string;
  status: 'pending' | 'self_submitted' | 'manager_reviewed' | 'completed';
  completed_at?: string;
  created_at: string;
  // joined
  employee?: Pick<Employee, 'id' | 'first_name' | 'last_name' | 'employee_code' | 'profile_photo_url'>;
  reviewer?: Pick<Employee, 'id' | 'first_name' | 'last_name'>;
  cycle?: PerformanceCycle;
}

export type GoalStatus = Goal['status'];
export type ReviewStatus = PerformanceReview['status'];

// ── Exit Management Types ───────────────────────────────────

export interface SeparationRequest {
  id: string;
  org_id: string;
  employee_id: string;
  separation_type: 'resignation' | 'termination' | 'retirement' | 'contract_end' | 'absconding';
  requested_date: string;
  last_working_day?: string;
  notice_period_days?: number;
  notice_waived: boolean;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  actioned_by?: string;
  actioned_on?: string;
  created_at: string;
  updated_at: string;
  // joined
  employee?: Pick<Employee,
    'id' | 'first_name' | 'last_name' | 'employee_code' |
    'profile_photo_url' | 'date_of_joining' | 'notice_period_days'
  > & { departments?: { name: string }; designations?: { title: string } };
  actioned_by_employee?: Pick<Employee, 'first_name' | 'last_name'>;
}

export interface ExitTask {
  id: string;
  org_id: string;
  separation_id: string;
  title: string;
  assigned_to?: string;
  due_date?: string;
  status: 'pending' | 'completed' | 'skipped';
  completed_on?: string;
  notes?: string;
  created_at: string;
  assigned_to_employee?: Pick<Employee, 'first_name' | 'last_name'>;
}

export interface ExitInterview {
  id: string;
  org_id: string;
  employee_id: string;
  separation_id?: string;
  interviewed_by?: string;
  interview_date?: string;
  reason_for_leaving?: string;
  job_satisfaction?: number;
  manager_rating?: number;
  work_env_rating?: number;
  compensation_rating?: number;
  growth_rating?: number;
  would_recommend_org?: boolean;
  rehire_recommended?: boolean;
  detailed_feedback?: string;
  confidential_notes?: string;
  created_at: string;
}

// ── Billing Types ───────────────────────────────────────────

export interface BillingInvoice {
  id: string;
  org_id: string;
  plan_id?: string;
  invoice_number: string;
  month: number;
  year: number;
  employee_count: number;
  days_in_month: number;
  rate_per_day: number;
  subtotal: number;
  min_billing_applied: boolean;
  gst_percent: number;
  gst_amount: number;
  total_amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'waived';
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  phonepe_order_id?: string;
  phonepe_payment_id?: string;
  due_date?: string;
  paid_at?: string;
  pdf_url?: string;
  created_at: string;
  plan?: SubscriptionPlan;
}
