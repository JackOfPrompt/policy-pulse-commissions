import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Camera } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { INDIAN_STATES, BLOOD_GROUPS, GENDERS } from '@/lib/constants';

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  gender: z.string().optional(),
  blood_group: z.string().optional(),
  address_line1: z.string().optional(),
  address_line2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  emergency_contact_relation: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const ProfileTab: React.FC = () => {
  const { user, orgUser, org } = useAuth();
  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  const pwForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
  });

  useEffect(() => {
    const load = async () => {
      if (!orgUser?.employee_id) { setLoading(false); return; }
      const { data } = await supabase
        .from('employees')
        .select('*')
        .eq('id', orgUser.employee_id)
        .single();
      if (data) {
        setEmployee(data);
        setPhotoUrl(data.profile_photo_url);
        reset({
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone || '',
          date_of_birth: data.date_of_birth || '',
          gender: data.gender || '',
          blood_group: data.blood_group || '',
          address_line1: data.address_line1 || '',
          address_line2: data.address_line2 || '',
          city: data.city || '',
          state: data.state || '',
          pincode: data.pincode || '',
          emergency_contact_name: data.emergency_contact_name || '',
          emergency_contact_phone: data.emergency_contact_phone || '',
          emergency_contact_relation: data.emergency_contact_relation || '',
        });
      }
      setLoading(false);
    };
    load();
  }, [orgUser, reset]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !org || !employee) return;
    const path = `${org.id}/${employee.id}/profile-${Date.now()}`;
    const { error: uploadError } = await supabase.storage.from('employee-photos').upload(path, file, { upsert: true });
    if (uploadError) { toast.error('Upload failed'); return; }
    const { data } = supabase.storage.from('employee-photos').getPublicUrl(path);
    await supabase.from('employees').update({ profile_photo_url: data.publicUrl }).eq('id', employee.id);
    setPhotoUrl(data.publicUrl);
    toast.success('Photo updated');
  };

  const onSaveProfile = async (values: ProfileFormValues) => {
    if (!employee) return;
    setSaving(true);
    const { error } = await supabase.from('employees').update({
      first_name: values.first_name,
      last_name: values.last_name,
      phone: values.phone || null,
      date_of_birth: values.date_of_birth || null,
      gender: values.gender || null,
      blood_group: values.blood_group || null,
      address_line1: values.address_line1 || null,
      address_line2: values.address_line2 || null,
      city: values.city || null,
      state: values.state || null,
      pincode: values.pincode || null,
      emergency_contact_name: values.emergency_contact_name || null,
      emergency_contact_phone: values.emergency_contact_phone || null,
      emergency_contact_relation: values.emergency_contact_relation || null,
    }).eq('id', employee.id);
    if (error) toast.error(error.message);
    else toast.success('Profile updated');
    setSaving(false);
  };

  const onChangePassword = async (values: z.infer<typeof passwordSchema>) => {
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password: values.newPassword });
    if (error) toast.error(error.message);
    else { toast.success('Password updated'); pwForm.reset(); }
    setChangingPw(false);
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  if (!employee) return <p className="text-muted-foreground text-sm">No employee profile linked to your account.</p>;

  const initials = `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`.toUpperCase();

  return (
    <div className="space-y-6">
      {/* Photo + Personal Info */}
      <Card>
        <CardHeader><CardTitle>Personal Information</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative group">
              <Avatar className="h-24 w-24">
                <AvatarImage src={photoUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xl">{initials}</AvatarFallback>
              </Avatar>
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera className="h-6 w-6 text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{employee.first_name} {employee.last_name}</p>
              <p className="text-sm text-muted-foreground">{employee.email}</p>
              <p className="text-xs text-muted-foreground">{employee.employee_code}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-5">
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
                <Label>Email</Label>
                <Input value={employee.email} readOnly className="bg-muted" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register('phone')} />
              </div>
              <div className="space-y-1.5">
                <Label>Date of Birth</Label>
                <Input type="date" {...register('date_of_birth')} />
              </div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select defaultValue={employee.gender || ''} onValueChange={(v) => setValue('gender', v)}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {GENDERS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Blood Group</Label>
                <Select defaultValue={employee.blood_group || ''} onValueChange={(v) => setValue('blood_group', v)}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Address</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Address Line 1</Label>
                  <Input {...register('address_line1')} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Address Line 2</Label>
                  <Input {...register('address_line2')} />
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Input {...register('city')} />
                </div>
                <div className="space-y-1.5">
                  <Label>State</Label>
                  <Select defaultValue={employee.state || ''} onValueChange={(v) => setValue('state', v)}>
                    <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Pincode</Label>
                  <Input {...register('pincode')} />
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Emergency Contact</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Contact Name</Label>
                  <Input {...register('emergency_contact_name')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input {...register('emergency_contact_phone')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Relation</Label>
                  <Input {...register('emergency_contact_relation')} placeholder="Spouse, Parent, etc." />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={pwForm.handleSubmit(onChangePassword)} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input type="password" {...pwForm.register('newPassword')} />
              {pwForm.formState.errors.newPassword && <p className="text-sm text-destructive">{pwForm.formState.errors.newPassword.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Confirm New Password</Label>
              <Input type="password" {...pwForm.register('confirmPassword')} />
              {pwForm.formState.errors.confirmPassword && <p className="text-sm text-destructive">{pwForm.formState.errors.confirmPassword.message}</p>}
            </div>
            <Button type="submit" disabled={changingPw}>
              {changingPw && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileTab;
