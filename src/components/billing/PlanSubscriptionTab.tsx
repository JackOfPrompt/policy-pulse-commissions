import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useBilling } from '@/hooks/useBilling';
import { useAuth } from '@/context/AuthContext';
import { SubscriptionPlan } from '@/types';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Check, X, Crown } from 'lucide-react';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

const featureLabels: Record<string, string> = {
  attendance: 'Attendance & Geotagging',
  leave: 'Leave Management',
  payroll: 'Payroll & Payslips',
  performance: 'Performance & OKRs',
  recruitment: 'Recruitment Module',
};

const PlanSubscriptionTab: React.FC = () => {
  const { plans, fetchPlans, changePlan } = useBilling();
  const { org } = useAuth();
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [confirmPlan, setConfirmPlan] = useState<SubscriptionPlan | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await fetchPlans();
      if (org) {
        const { data } = await supabase
          .from('organizations')
          .select('plan_id, subscription_plans(*)')
          .eq('id', org.id)
          .single();
        setCurrentPlanId(data?.plan_id || null);
        setCurrentPlan((data as any)?.subscription_plans || null);
      }
      setLoading(false);
    };
    load();
  }, [fetchPlans, org]);

  const handleUpgrade = async () => {
    if (!confirmPlan) return;
    const { error } = await changePlan(confirmPlan.id);
    if (error) toast.error('Failed to change plan');
    else {
      toast.success(`Plan updated to ${confirmPlan.name}. Effective from next billing cycle.`);
      setCurrentPlanId(confirmPlan.id);
      setCurrentPlan(confirmPlan);
    }
    setConfirmPlan(null);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Current Plan Card */}
      {currentPlan && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-primary" />
              Current Plan: {currentPlan.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Rate: </span>
                <span className="font-medium">₹{currentPlan.rate_per_day}/day per employee</span>
              </div>
              <div>
                <span className="text-muted-foreground">Min Billing: </span>
                <span className="font-medium">₹{currentPlan.min_billing_amount}/month</span>
              </div>
              {currentPlan.max_employees && (
                <div>
                  <span className="text-muted-foreground">Max Employees: </span>
                  <span className="font-medium">{currentPlan.max_employees}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Org Status */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Organization Status:</span>
            <Badge variant={org?.status === 'active' ? 'default' : 'secondary'}>
              {org?.status}
            </Badge>
          </div>
          {org?.status === 'trial' && org.trial_ends_at && (
            <p className="text-xs text-muted-foreground mt-1">
              Trial expires: {new Date(org.trial_ends_at).toLocaleDateString('en-IN')}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            Contact support@worknest.in to cancel subscription.
          </p>
        </CardContent>
      </Card>

      {/* Plan Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          return (
            <Card key={plan.id} className={isCurrent ? 'border-primary ring-1 ring-primary/20' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  {isCurrent && <Badge>Current</Badge>}
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-primary">₹{plan.rate_per_day}</span>
                  <span className="text-sm text-muted-foreground">/day per employee</span>
                </div>
                <p className="text-xs text-muted-foreground">Min ₹{plan.min_billing_amount}/month</p>
                {plan.max_employees && (
                  <p className="text-xs text-muted-foreground">Up to {plan.max_employees} employees</p>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {Object.entries(featureLabels).map(([key, label]) => {
                    const enabled = plan.features?.[key];
                    return (
                      <div key={key} className="flex items-center gap-2 text-sm">
                        {enabled ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/50" />
                        )}
                        <span className={enabled ? '' : 'text-muted-foreground/50'}>{label}</span>
                      </div>
                    );
                  })}
                </div>
                {isCurrent ? (
                  <Button variant="outline" className="w-full" disabled>
                    Current Plan
                  </Button>
                ) : (
                  <Button className="w-full" onClick={() => setConfirmPlan(plan)}>
                    {currentPlan && plan.rate_per_day > currentPlan.rate_per_day ? 'Upgrade' : 'Switch'}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={!!confirmPlan}
        onOpenChange={() => setConfirmPlan(null)}
        title={`Switch to ${confirmPlan?.name}?`}
        description="Your billing rate will update from next invoice."
        onConfirm={handleUpgrade}
        confirmLabel="Confirm"
      />
    </div>
  );
};

export default PlanSubscriptionTab;
