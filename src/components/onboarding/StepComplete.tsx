import React, { useEffect, useState } from 'react';
import { Check, Users, MapPin, Banknote, PartyPopper } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface Props {
  orgId: string;
  onFinish: () => void;
}

const StepComplete: React.FC<Props> = ({ orgId, onFinish }) => {
  const [deptCount, setDeptCount] = useState(0);

  useEffect(() => {
    supabase
      .from('departments')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .then(({ count }) => setDeptCount(count || 0));
  }, [orgId]);

  const summaryItems = [
    { label: 'Organization configured', done: true },
    { label: 'Work policies set', done: true },
    { label: `${deptCount} department${deptCount !== 1 ? 's' : ''} created`, done: true },
    { label: 'Your employee profile created', done: true },
  ];

  const nextActions = [
    {
      icon: Users,
      title: 'Invite employees',
      description: 'Add your team to WorkNest',
      cta: 'Add Employees',
      href: '/employees/add',
    },
    {
      icon: MapPin,
      title: 'Set up attendance',
      description: 'Configure office locations for geotagging',
      cta: 'Set Up Attendance',
      href: '/attendance',
    },
    {
      icon: Banknote,
      title: 'Run your first payroll',
      description: 'Once employees are added, run payroll',
      cta: 'Explore Payroll',
      href: '/payroll',
    },
  ];

  return (
    <div className="text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
        <PartyPopper className="h-8 w-8 text-success" />
      </div>
      <h2 className="mt-4 font-display text-2xl font-bold text-foreground">🎉 WorkNest is ready!</h2>
      <p className="mt-1 text-sm text-muted-foreground">Your HR workspace has been set up. Here's what's waiting for you.</p>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-2 gap-3 text-left">
        {summaryItems.map((item) => (
          <div key={item.label} className="flex items-center gap-2 rounded-lg border border-border bg-card p-3">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/10">
              <Check className="h-3.5 w-3.5 text-success" />
            </div>
            <span className="text-sm font-medium text-foreground">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Next Actions */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3 text-left">
        {nextActions.map((action) => (
          <Card key={action.title} className="flex flex-col items-start p-4">
            <action.icon className="h-6 w-6 text-primary" />
            <h3 className="mt-2 text-sm font-semibold text-foreground">{action.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{action.description}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={onFinish}>
              {action.cta}
            </Button>
          </Card>
        ))}
      </div>

      {/* Trial Banner */}
      <div className="mt-6 rounded-lg bg-primary/5 border border-primary/20 p-4">
        <p className="text-sm text-foreground">
          You're on a <span className="font-semibold">30-day free trial</span>. After trial, you'll be charged ₹1/employee/day + GST. No credit card needed now.
        </p>
      </div>

      {/* Finish */}
      <Button className="mt-6 w-full" size="lg" onClick={onFinish}>
        Go to Dashboard →
      </Button>
    </div>
  );
};

export default StepComplete;
