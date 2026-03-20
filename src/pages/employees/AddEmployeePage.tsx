import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Save, AlertTriangle, Loader2 } from 'lucide-react';
import { INDIAN_STATES, BLOOD_GROUPS, GENDERS, EMPLOYMENT_TYPES, EMPLOYMENT_STATUSES } from '@/lib/constants';
import type { Department, Designation, Employee } from '@/types';

interface FormData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  blood_group: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  department_id: string;
  designation_id: string;
  manager_id: string;
  employment_type: string;
  employment_status: string;
  date_of_joining: string;
  probation_end_date: string;
  work_location: string;
  pan: string;
  aadhaar_last4: string;
  uan: string;
  esic_number: string;
  bank_name: string;
  bank_account_no: string;
  bank_ifsc: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;
  notice_period_days: number;
  rehire_eligible: boolean;
}

const initialForm: FormData = {
  first_name: '', last_name: '', email: '', phone: '',
  date_of_birth: '', gender: '', blood_group: '',
  address_line1: '', address_line2: '', city: '', state: '', pincode: '',
  department_id: '', designation_id: '', manager_id: '',
  employment_type: 'full_time', employment_status: 'active',
  date_of_joining: new Date().toISOString().split('T')[0],
  probation_end_date: '', work_location: '',
  pan: '', aadhaar_last4: '', uan: '', esic_number: '',
  bank_name: '', bank_account_no: '', bank_ifsc: '',
  emergency_contact_name: '', emergency_contact_phone: '', emergency_contact_relation: '',
  notice_period_days: 30, rehire_eligible: true,
};

const AddEmployeePage = () => {
  const { org } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormData>(initialForm);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [managers, setManagers] = useState<{ id: string; first_name: string; last_name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');

  useEffect(() => {
    if (!org?.id) return;
    Promise.all([
      supabase.from('departments').select('*').eq('org_id', org.id),
      supabase.from('designations').select('*').eq('org_id', org.id),
      supabase.from('employees').select('id, first_name, last_name').eq('org_id', org.id).eq('employment_status', 'active'),
      supabase.from('org_settings').select('probation_period_days, notice_period_days').eq('org_id', org.id).single(),
    ]).then(([deptRes, desigRes, mgrRes, settingsRes]) => {
      if (deptRes.data) setDepartments(deptRes.data as Department[]);
      if (desigRes.data) setDesignations(desigRes.data as Designation[]);
      if (mgrRes.data) setManagers(mgrRes.data);
      if (settingsRes.data) {
        const probDays = settingsRes.data.probation_period_days ?? 90;
        const noticeDays = settingsRes.data.notice_period_days ?? 30;
        const probEnd = new Date();
        probEnd.setDate(probEnd.getDate() + probDays);
        setForm(f => ({
          ...f,
          probation_end_date: probEnd.toISOString().split('T')[0],
          notice_period_days: noticeDays,
        }));
      }
    });
  }, [org?.id]);

  const updateField = (key: keyof FormData, value: string | number | boolean) => {
    setForm(f => ({ ...f, [key]: value }));
  };

  const handleSave = async () => {
    if (!org?.id) return;
    if (!form.first_name || !form.last_name || !form.email || !form.date_of_joining) {
      toast.error('Please fill in all required fields (Name, Email, Joining Date)');
      return;
    }

    setSaving(true);
    try {
      // Generate employee code
      const { count } = await supabase
        .from('employees')
        .select('*', { count: 'exact', head: true })
        .eq('org_id', org.id);

      const employee_code = `EMP${String((count ?? 0) + 1).padStart(3, '0')}`;

      const insertData: Record<string, unknown> = {
        org_id: org.id,
        employee_code,
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        date_of_joining: form.date_of_joining,
        employment_type: form.employment_type || 'full_time',
        employment_status: form.employment_status || 'active',
      };

      // Add optional fields only if provided
      if (form.phone) insertData.phone = form.phone;
      if (form.date_of_birth) insertData.date_of_birth = form.date_of_birth;
      if (form.gender) insertData.gender = form.gender;
      if (form.blood_group) insertData.blood_group = form.blood_group;
      if (form.address_line1) insertData.address_line1 = form.address_line1;
      if (form.address_line2) insertData.address_line2 = form.address_line2;
      if (form.city) insertData.city = form.city;
      if (form.state) insertData.state = form.state;
      if (form.pincode) insertData.pincode = form.pincode;
      if (form.department_id) insertData.department_id = form.department_id;
      if (form.designation_id) insertData.designation_id = form.designation_id;
      if (form.manager_id) insertData.manager_id = form.manager_id;
      if (form.probation_end_date) insertData.probation_end_date = form.probation_end_date;
      if (form.work_location) insertData.work_location = form.work_location;
      if (form.pan) insertData.pan = form.pan;
      if (form.aadhaar_last4) insertData.aadhaar_last4 = form.aadhaar_last4;
      if (form.uan) insertData.uan = form.uan;
      if (form.esic_number) insertData.esic_number = form.esic_number;
      if (form.bank_name) insertData.bank_name = form.bank_name;
      if (form.bank_account_no) insertData.bank_account_no = form.bank_account_no;
      if (form.bank_ifsc) insertData.bank_ifsc = form.bank_ifsc;
      if (form.emergency_contact_name) insertData.emergency_contact_name = form.emergency_contact_name;
      if (form.emergency_contact_phone) insertData.emergency_contact_phone = form.emergency_contact_phone;
      if (form.emergency_contact_relation) insertData.emergency_contact_relation = form.emergency_contact_relation;
      insertData.notice_period_days = form.notice_period_days;
      insertData.rehire_eligible = form.rehire_eligible;

      const { data: emp, error } = await supabase
        .from('employees')
        .insert(insertData as any)
        .select()
        .single();

      if (error) throw error;

      // Seed leave balances
      const currentYear = new Date().getFullYear();
      const { data: leaveTypes } = await supabase
        .from('leave_types').select('*').eq('org_id', org.id);

      if (leaveTypes && leaveTypes.length > 0 && emp) {
        await supabase.from('leave_balances').insert(
          leaveTypes.map((lt: any) => ({
            org_id: org.id,
            employee_id: emp.id,
            leave_type_id: lt.id,
            year: currentYear,
            allocated: lt.days_per_year,
            used: 0,
            carried_forward: 0,
          }))
        );
      }

      toast.success('Employee added successfully');
      navigate(`/employees/${emp.id}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to add employee');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (label: string, key: keyof FormData, opts?: {
    type?: string; required?: boolean; placeholder?: string;
  }) => (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label} {opts?.required && <span className="text-destructive">*</span>}
      </Label>
      <Input
        type={opts?.type ?? 'text'}
        placeholder={opts?.placeholder ?? ''}
        value={String(form[key] ?? '')}
        onChange={(e) => updateField(key, opts?.type === 'number' ? Number(e.target.value) : e.target.value)}
      />
    </div>
  );

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between">
          <PageHeader title="Add Employee" description="Add a new team member to your organization" />
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Employee
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="job">Job Details</TabsTrigger>
            <TabsTrigger value="financial">Financial & ID</TabsTrigger>
            <TabsTrigger value="emergency">Emergency & Exit</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Basic details about the employee</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderField('First Name', 'first_name', { required: true, placeholder: 'John' })}
                  {renderField('Last Name', 'last_name', { required: true, placeholder: 'Doe' })}
                  {renderField('Email', 'email', { required: true, type: 'email', placeholder: 'john@company.com' })}
                  {renderField('Phone', 'phone', { placeholder: '+91 9876543210' })}
                  {renderField('Date of Birth', 'date_of_birth', { type: 'date' })}

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Gender</Label>
                    <Select value={form.gender} onValueChange={(v) => updateField('gender', v)}>
                      <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                      <SelectContent>
                        {GENDERS.map(g => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Blood Group</Label>
                    <Select value={form.blood_group} onValueChange={(v) => updateField('blood_group', v)}>
                      <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                      <SelectContent>
                        {BLOOD_GROUPS.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <h4 className="text-sm font-semibold text-foreground mb-4">Address</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderField('Address Line 1', 'address_line1', { placeholder: 'Street address' })}
                    {renderField('Address Line 2', 'address_line2', { placeholder: 'Apartment, suite, etc.' })}
                    {renderField('City', 'city', { placeholder: 'Mumbai' })}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">State</Label>
                      <Select value={form.state} onValueChange={(v) => updateField('state', v)}>
                        <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                        <SelectContent>
                          {INDIAN_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    {renderField('Pincode', 'pincode', { placeholder: '400001' })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="job" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Job Details</CardTitle>
                <CardDescription>Employment and organizational information</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Department <span className="text-destructive">*</span></Label>
                    <Select value={form.department_id} onValueChange={(v) => updateField('department_id', v)}>
                      <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                      <SelectContent>
                        {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Designation <span className="text-destructive">*</span></Label>
                    <Select value={form.designation_id} onValueChange={(v) => updateField('designation_id', v)}>
                      <SelectTrigger><SelectValue placeholder="Select designation" /></SelectTrigger>
                      <SelectContent>
                        {designations.map(d => <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Reporting Manager</Label>
                    <Select value={form.manager_id} onValueChange={(v) => updateField('manager_id', v)}>
                      <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                      <SelectContent>
                        {managers.map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.first_name} {m.last_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Employment Type <span className="text-destructive">*</span></Label>
                    <Select value={form.employment_type} onValueChange={(v) => updateField('employment_type', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Employment Status <span className="text-destructive">*</span></Label>
                    <Select value={form.employment_status} onValueChange={(v) => updateField('employment_status', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  {renderField('Date of Joining', 'date_of_joining', { required: true, type: 'date' })}
                  {renderField('Probation End Date', 'probation_end_date', { type: 'date' })}
                  {renderField('Work Location', 'work_location', { placeholder: 'Office / Remote / Hybrid' })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="financial" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Financial & Identity</CardTitle>
                <CardDescription>Sensitive information — stored securely</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                  <p className="text-sm text-warning">This data is sensitive. Stored securely with encryption.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderField('PAN', 'pan', { placeholder: 'ABCDE1234F' })}
                  {renderField('Aadhaar Last 4 Digits', 'aadhaar_last4', { placeholder: '1234' })}
                  {renderField('UAN (PF)', 'uan', { placeholder: 'UAN number' })}
                  {renderField('ESIC Number', 'esic_number', { placeholder: 'ESIC number' })}
                </div>
                <div className="pt-4 border-t border-border">
                  <h4 className="text-sm font-semibold text-foreground mb-4">Bank Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderField('Bank Name', 'bank_name', { placeholder: 'State Bank of India' })}
                    {renderField('Account Number', 'bank_account_no', { placeholder: '1234567890' })}
                    {renderField('IFSC Code', 'bank_ifsc', { placeholder: 'SBIN0001234' })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergency" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Emergency Contact & Exit Info</CardTitle>
                <CardDescription>Emergency contact details and exit policy</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderField('Emergency Contact Name', 'emergency_contact_name', { placeholder: 'Contact name' })}
                  {renderField('Emergency Contact Phone', 'emergency_contact_phone', { placeholder: '+91 9876543210' })}
                  {renderField('Relation', 'emergency_contact_relation', { placeholder: 'Spouse / Parent / Sibling' })}
                  {renderField('Notice Period (days)', 'notice_period_days', { type: 'number' })}

                  <div className="space-y-1.5 md:col-span-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={form.rehire_eligible}
                        onCheckedChange={(v) => updateField('rehire_eligible', v)}
                      />
                      <Label className="text-sm font-medium">Eligible for Rehire</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
};

export default AddEmployeePage;
