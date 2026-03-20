import React, { useEffect, useState } from 'react';
import { Receipt, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useGroup } from '@/hooks/useGroup';
import { supabase } from '@/lib/supabase';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupBillingPage() {
  const { group, subsidiaries, fetchSubsidiaries, fetchGroupBillingSummary } = useGroup();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSubsidiaries(); }, [fetchSubsidiaries]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const result = await fetchGroupBillingSummary(month, year);
      setSummary(result?.data);
      setLoading(false);
    };
    load();
  }, [month, year, fetchGroupBillingSummary]);

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(year - 1); }
    else setMonth(month - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(year + 1); }
    else setMonth(month + 1);
  };

  const monthName = new Date(year, month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  if (loading) return <LoadingSpinner />;

  const invoices = (summary as any)?.invoices || [];
  const totalBilled = Number((summary as any)?.total_billed || 0);
  const totalPaid = Number((summary as any)?.total_paid || 0);
  const totalPending = Number((summary as any)?.total_pending || 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Group Billing — {monthName}</h1>
          <p className="text-sm text-muted-foreground">Per-company billing · {group?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm font-medium min-w-[120px] text-center">{monthName}</span>
          <Button variant="outline" size="sm" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="p-4 text-center">
          <p className="text-lg font-bold text-foreground">₹{totalBilled.toLocaleString('en-IN')}</p>
          <p className="text-xs text-muted-foreground">Total Billed</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-lg font-bold text-emerald-600">₹{totalPaid.toLocaleString('en-IN')}</p>
          <p className="text-xs text-muted-foreground">Paid</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-lg font-bold text-amber-600">₹{totalPending.toLocaleString('en-IN')}</p>
          <p className="text-xs text-muted-foreground">Pending</p>
        </CardContent></Card>
      </div>

      {/* Per-company invoices */}
      <div className="space-y-4">
        {invoices.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No invoices found for this period</CardContent></Card>
        ) : (
          invoices.map((inv: any) => (
            <Card key={inv.org_id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-bold">{inv.subsidiary_code}</Badge>
                      <span className="font-semibold text-foreground">{inv.org_name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {monthName} · {inv.employees} employees
                    </p>
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between w-48">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium">₹{Number(inv.subtotal || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between w-48">
                        <span className="text-muted-foreground">GST:</span>
                        <span className="font-medium">₹{Number(inv.gst || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between w-48 border-t border-border pt-1">
                        <span className="font-semibold">Total:</span>
                        <span className="font-bold">₹{Number(inv.total || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <Badge variant={inv.status === 'paid' ? 'default' : inv.status === 'overdue' ? 'destructive' : 'secondary'} className="capitalize">
                      {inv.status}
                    </Badge>
                    {inv.due_date && (
                      <p className="text-xs text-muted-foreground">Due: {inv.due_date}</p>
                    )}
                    {inv.paid_at && (
                      <p className="text-xs text-emerald-600">Paid: {new Date(inv.paid_at).toLocaleDateString('en-IN')}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
