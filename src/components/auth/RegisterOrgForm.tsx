import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Check, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Name is too short'),
    email: z.string().email('Enter a valid email'),
    company_name: z.string().min(2, 'Company name is too short'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string(),
    plan_id: z.string().uuid('Select a plan'),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

interface Plan {
  id: string;
  name: string;
  code: string;
  rate_per_day: number;
  max_employees: number | null;
}

const strengthLabel = (pw: string) => {
  if (pw.length < 8) return { label: 'Too short', color: 'bg-destructive', pct: 20 };
  let score = 0;
  if (/[a-z]/.test(pw)) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', color: 'bg-destructive', pct: 33 };
  if (score <= 2) return { label: 'Fair', color: 'bg-warning', pct: 66 };
  return { label: 'Strong', color: 'bg-success', pct: 100 };
};

const progressSteps = [
  'Creating your account...',
  'Setting up your workspace...',
  'Preparing your HR tools...',
  'All done! Redirecting...',
];

const RegisterOrgForm: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(-1);
  const [plans, setPlans] = useState<Plan[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { plan_id: '' },
  });

  const password = watch('password', '');
  const selectedPlan = watch('plan_id');
  const strength = strengthLabel(password);

  useEffect(() => {
    supabase
      .from('subscription_plans')
      .select('id, name, code, rate_per_day, max_employees')
      .eq('is_active', true)
      .order('rate_per_day', { ascending: false })
      .then(({ data }) => {
        if (data) setPlans(data);
      });
  }, []);

  const onSubmit = async (values: RegisterValues) => {
    setIsLoading(true);
    try {
      // Step 1
      setProgressStep(0);
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { data: { full_name: values.full_name } },
      });
      if (authError) throw authError;

      // Step 2
      setProgressStep(1);
      const slug =
        values.company_name
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);
      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .insert({
          name: values.company_name,
          slug,
          email: values.email,
          plan_id: values.plan_id,
          status: 'trial',
        })
        .select()
        .single();
      if (orgError) throw orgError;

      // Step 3
      setProgressStep(2);
      await supabase.rpc('setup_new_org', { p_org_id: org.id });

      // Step 4
      setProgressStep(3);
      await supabase.from('org_users').insert({
        org_id: org.id,
        user_id: authData.user!.id,
        role: 'super_admin',
        is_active: true,
      });

      toast.success('Account created successfully!');
      setTimeout(() => navigate('/onboarding'), 800);
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
      setProgressStep(-1);
    } finally {
      setIsLoading(false);
    }
  };

  const fallbackPlans: Plan[] = [
    { id: '', name: 'Starter', code: 'starter', rate_per_day: 1, max_employees: 50 },
    { id: '', name: 'Growth', code: 'growth', rate_per_day: 1, max_employees: 200 },
    { id: '', name: 'Enterprise', code: 'enterprise', rate_per_day: 0.9, max_employees: null },
  ];

  const displayPlans = plans.length > 0 ? plans : fallbackPlans;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-foreground">Register your company</h1>
      <div className="mt-2 flex items-center gap-2">
        <p className="text-sm text-muted-foreground">Start your 30-day free trial</p>
        <Badge variant="secondary" className="text-xs">Free Trial</Badge>
      </div>

      {progressStep >= 0 && isLoading ? (
        <div className="mt-10 space-y-4">
          {progressSteps.map((step, i) => (
            <div key={i} className="flex items-center gap-3">
              {i < progressStep ? (
                <Check className="h-5 w-5 text-success" />
              ) : i === progressStep ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : (
                <div className="h-5 w-5 rounded-full border-2 border-border" />
              )}
              <span
                className={cn(
                  'text-sm',
                  i <= progressStep ? 'text-foreground font-medium' : 'text-muted-foreground'
                )}
              >
                {step}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Full Name</Label>
            <Input id="full_name" placeholder="Your full name" {...register('full_name')} />
            {errors.full_name && <p className="text-sm text-destructive">{errors.full_name.message}</p>}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Work Email</Label>
            <Input id="reg-email" type="email" placeholder="you@company.com" {...register('email')} />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>

          {/* Company Name */}
          <div className="space-y-1.5">
            <Label htmlFor="company_name">Company Name</Label>
            <Input id="company_name" placeholder="Acme Pvt Ltd" {...register('company_name')} />
            {errors.company_name && <p className="text-sm text-destructive">{errors.company_name.message}</p>}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password</Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a strong password"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all', strength.color)}
                    style={{ width: `${strength.pct}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">{strength.label}</span>
              </div>
            )}
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="confirm_password">Confirm Password</Label>
            <Input
              id="confirm_password"
              type="password"
              placeholder="Re-enter password"
              {...register('confirm_password')}
            />
            {errors.confirm_password && (
              <p className="text-sm text-destructive">{errors.confirm_password.message}</p>
            )}
          </div>

          {/* Plan Selector */}
          <div className="space-y-2">
            <Label>Select Plan</Label>
            <div className="grid grid-cols-3 gap-3">
              {displayPlans.map((plan) => {
                const isPopular = plan.code === 'growth';
                const isSelected = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id || plan.code}
                    type="button"
                    disabled={!plan.id}
                    onClick={() => setValue('plan_id', plan.id, { shouldValidate: true })}
                    className={cn(
                      'relative flex flex-col items-center rounded-xl border-2 p-3 text-center transition-all',
                      isSelected
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/40',
                      !plan.id && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {isPopular && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary text-primary-foreground text-[10px] px-2 py-0">
                          <Star className="h-3 w-3 mr-0.5" /> Popular
                        </Badge>
                      </div>
                    )}
                    <span className="mt-1 text-sm font-semibold text-foreground">{plan.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {plan.max_employees ? `Up to ${plan.max_employees} emp` : 'Unlimited'}
                    </span>
                    <span className="mt-1 text-lg font-bold text-primary">
                      ₹{plan.rate_per_day}
                      <span className="text-xs font-normal text-muted-foreground">/day/emp</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.plan_id && <p className="text-sm text-destructive">{errors.plan_id.message}</p>}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Account & Start Free Trial'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
};

export default RegisterOrgForm;
