import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useBilling } from '@/hooks/useBilling';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import { IndianRupee, TrendingUp, Users, Calendar } from 'lucide-react';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

interface BillData {
  month: number;
  year: number;
  headcount: number;
  rate: number;
  daysInMonth: number;
  daysPassed: number;
  projectedSubtotal: number;
  minBillingApplied: boolean;
  subtotal: number;
  gst: number;
  total: number;
  accrued: number;
  planName: string;
}

const CurrentBillTab: React.FC = () => {
  const { calculateCurrentBill } = useBilling();
  const { org } = useAuth();
  const [bill, setBill] = useState<BillData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await calculateCurrentBill();
      setBill(data);
      setLoading(false);
    };
    load();
  }, [calculateCurrentBill]);

  if (loading) return <LoadingSpinner />;
  if (!bill) return <p className="text-muted-foreground">Unable to calculate bill.</p>;

  const monthName = format(new Date(bill.year, bill.month - 1), 'MMMM yyyy');
  const trialDaysLeft = org?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(org.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="space-y-6">
      {/* Trial Banner */}
      {org?.status === 'trial' && trialDaysLeft !== null && (
        <Card className="border-warning bg-warning/5">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-warning">
                  🎉 You're on a free trial until {org.trial_ends_at ? format(new Date(org.trial_ends_at), 'dd MMM yyyy') : 'N/A'}
                </p>
                <p className="text-sm text-muted-foreground">No charges during trial. Days remaining: {trialDaysLeft}</p>
              </div>
              <Button variant="outline" size="sm">Upgrade Plan</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live Bill Widget */}
      <Card className="border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-primary" />
            Current Month Bill
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Column */}
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Current Month</p>
                <p className="text-lg font-semibold">{monthName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Plan</p>
                <Badge variant="secondary">{bill.planName}</Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Projected Total</p>
                <p className="text-3xl font-bold text-primary">
                  ₹{bill.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-muted-foreground">(Projected for full month)</p>
              </div>
            </div>

            {/* Right Column - Breakdown */}
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active Employees</span>
                <span className="font-medium">{bill.headcount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">× Days in Month</span>
                <span className="font-medium">{bill.daysInMonth}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">× Rate per Day</span>
                <span className="font-medium">₹{bill.rate}</span>
              </div>
              <hr className="border-border" />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">₹{bill.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
              {bill.minBillingApplied && (
                <p className="text-xs text-warning">Minimum billing applied (₹500)</p>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST (18%)</span>
                <span className="font-medium">₹{bill.gst.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
              <hr className="border-border" />
              <div className="flex justify-between text-base font-bold">
                <span>Total Due</span>
                <span className="text-primary">₹{bill.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accrued So Far */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium">
              Accrued so far: ₹{bill.accrued.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-muted-foreground">
              Day {bill.daysPassed} of {bill.daysInMonth}
            </p>
          </div>
          <Progress value={(bill.daysPassed / bill.daysInMonth) * 100} className="h-2" />
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{bill.headcount}</p>
              <p className="text-xs text-muted-foreground">Active Employees</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">₹{(bill.rate * 30).toLocaleString('en-IN')}</p>
              <p className="text-xs text-muted-foreground">Per Employee/Month</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">₹{bill.rate}</p>
              <p className="text-xs text-muted-foreground">Rate per Day</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CurrentBillTab;
