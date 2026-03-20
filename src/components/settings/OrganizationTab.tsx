import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { INDIAN_STATES } from '@/lib/constants';

const INDUSTRIES = ['IT/Software', 'Manufacturing', 'Retail', 'Healthcare', 'Finance', 'FMCG', 'Education', 'Construction', 'Other'];

const schema = z.object({
  name: z.string().min(2),
  industry: z.string().min(1),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  phone: z.string().min(10),
  email: z.string().email(),
  address: z.string().optional(),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const OrganizationTab: React.FC = () => {
  const { org } = useAuth();
  const [saving, setSaving] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: org?.name || '',
      industry: org?.industry || '',
      gstin: org?.gstin || '',
      pan: org?.pan || '',
      phone: org?.phone || '',
      email: org?.email || '',
      address: org?.address || '',
      city: org?.city || '',
      state: org?.state || '',
      pincode: org?.pincode || '',
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!org) return;
    setSaving(true);
    const { error } = await supabase
      .from('organizations')
      .update({
        name: values.name,
        industry: values.industry,
        gstin: values.gstin || null,
        pan: values.pan || null,
        phone: values.phone,
        email: values.email,
        address: values.address || null,
        city: values.city,
        state: values.state,
        pincode: values.pincode || null,
      })
      .eq('id', org.id);
    if (error) toast.error(error.message);
    else toast.success('Organization details saved');
    setSaving(false);
  };

  if (!org) return null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Organization Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Company Name *</Label>
                <Input {...register('name')} />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Industry *</Label>
                <Select defaultValue={org.industry || ''} onValueChange={(v) => setValue('industry', v, { shouldValidate: true })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.industry && <p className="text-sm text-destructive">{errors.industry.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>GSTIN</Label>
                <Input {...register('gstin')} placeholder="22AAAAA0000A1Z5" />
              </div>
              <div className="space-y-1.5">
                <Label>PAN</Label>
                <Input {...register('pan')} placeholder="ABCDE1234F" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone *</Label>
                <Input {...register('phone')} />
                {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Company Email *</Label>
                <Input type="email" {...register('email')} />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address</Label>
                <Input {...register('address')} />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input {...register('city')} />
                {errors.city && <p className="text-sm text-destructive">{errors.city.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>State *</Label>
                <Select defaultValue={org.state || ''} onValueChange={(v) => setValue('state', v, { shouldValidate: true })}>
                  <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.state && <p className="text-sm text-destructive">{errors.state.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Pincode</Label>
                <Input {...register('pincode')} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/30">
        <CardHeader><CardTitle className="text-destructive">Danger Zone</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Deleting your organization will permanently remove all data. This action cannot be undone.</p>
          <div className="flex items-center gap-3">
            <Input
              placeholder={`Type "${org.name}" to confirm`}
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              className="max-w-xs"
            />
            <Button
              variant="destructive"
              disabled={deleteInput !== org.name}
              onClick={() => toast.warning('Please contact support@worknest.in to delete your organization.')}
            >
              Delete Organization
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrganizationTab;
