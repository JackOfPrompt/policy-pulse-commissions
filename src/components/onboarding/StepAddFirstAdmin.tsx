import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { GENDERS, EMPLOYMENT_TYPES } from '@/lib/constants';
import type { Organization } from '@/types';
import type { User } from '@supabase/supabase-js';

const schema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name: z.string().min(1, 'Required'),
  employee_code: z.string().min(1, 'Required'),
  department_id: z.string().uuid('Select a department'),
  designation_id: z.string().optional(),
  date_of_joining: z.string().min(1, 'Required'),
  employment_type: z.string().min(1, 'Required'),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  gender: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  org: Organization;
  user: User;
  onNext: () => void;
  onBack: () => void;
}

const StepAddFirstAdmin: React.FC<Props> = ({ org, user, onNext, onBack }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [designations, setDesignations] = useState<{ id: string; title: string }[]>([]);

  const fullName = user.user_metadata?.full_name || '';
  const [firstName, ...lastParts] = fullName.split(' ');

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: firstName || '',
      last_name: lastParts.join(' ') || '',
      employee_code: 'EMP001',
      date_of_joining: new Date().toISOString().split('T')[0],
      employment_type: 'full_time',
    },
  });

  const selectedDeptId = watch('department_id');

  useEffect(() => {
    supabase.from('departments').select('id, name').eq('org_id', org.id).order('name')
      .then(({ data }) => { if (data) setDepartments(data); });
  }, [org.id]);

  useEffect(() => {
    if (selectedDeptId) {
      supabase.from('designations').select('id, title').eq('org_id', org.id)
        .then(({ data }) => { if (data) setDesignations(data); });
    }
  }, [selectedDeptId, org.id]);

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      // Create employee
      const { data: emp, error: empError } = await supabase
        .from('employees')
        .insert({
          org_id: org.id,
          user_id: user.id,
          employee_code: values.employee_code,
          first_name: values.first_name,
          last_name: values.last_name,
          email: user.email!,
          department_id: values.department_id,
          designation_id: values.designation_id || null,
          date_of_joining: values.date_of_joining,
          employment_type: values.employment_type,
          phone: values.phone || null,
          date_of_birth: values.date_of_birth || null,
          gender: values.gender || null,
          employment_status: 'active',
          probation_status: 'confirmed',
        })
        .select()
        .single();

      if (empError) throw empError;

      // Link to org_user
      await supabase
        .from('org_users')
        .update({ employee_id: emp.id })
        .eq('user_id', user.id)
        .eq('org_id', org.id);

      // Seed leave balances
      const currentYear = new Date().getFullYear();
      const { data: leaveTypes } = await supabase
        .from('leave_types')
        .select('id, days_per_year')
        .eq('org_id', org.id);

      if (leaveTypes && leaveTypes.length > 0) {
        const balances = leaveTypes.map((lt) => ({
          org_id: org.id,
          employee_id: emp.id,
          leave_type_id: lt.id,
          year: currentYear,
          allocated: lt.days_per_year,
          used: 0,
          carried_forward: 0,
        }));
        await supabase.from('leave_balances').insert(balances);
      }

      toast.success('Employee profile created');
      onNext();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create employee');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2 className="font-display text-xl font-semibold text-foreground">Add yourself as an employee</h2>
      <p className="mt-1 text-sm text-muted-foreground">Create your employee profile to complete setup</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>First Name *</Label>
            <Input {...register('first_name')} />
            {errors.first_name && <p className="text-sm text-destructive">{errors.first_name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Last Name *</Label>
            <Input {...register('last_name')} />
            {errors.last_name && <p className="text-sm text-destructive">{errors.last_name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Employee Code *</Label>
            <Input {...register('employee_code')} />
            {errors.employee_code && <p className="text-sm text-destructive">{errors.employee_code.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Department *</Label>
            <Select onValueChange={(v) => setValue('department_id', v, { shouldValidate: true })}>
              <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.department_id && <p className="text-sm text-destructive">{errors.department_id.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Designation</Label>
            <Select onValueChange={(v) => setValue('designation_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select designation" /></SelectTrigger>
              <SelectContent>
                {designations.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date of Joining *</Label>
            <Input type="date" {...register('date_of_joining')} />
            {errors.date_of_joining && <p className="text-sm text-destructive">{errors.date_of_joining.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Employment Type *</Label>
            <Select defaultValue="full_time" onValueChange={(v) => setValue('employment_type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {EMPLOYMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Phone</Label>
            <Input {...register('phone')} placeholder="+91 98765 43210" />
          </div>
          <div className="space-y-1.5">
            <Label>Date of Birth</Label>
            <Input type="date" {...register('date_of_birth')} />
          </div>
          <div className="space-y-1.5">
            <Label>Gender</Label>
            <Select onValueChange={(v) => setValue('gender', v)}>
              <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
              <SelectContent>
                {GENDERS.map((g) => (
                  <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onBack}>Back</Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Continue
          </Button>
        </div>
      </form>
    </div>
  );
};

export default StepAddFirstAdmin;
