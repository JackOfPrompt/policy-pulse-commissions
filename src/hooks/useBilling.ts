import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import { BillingInvoice, SubscriptionPlan } from '@/types';
import { getDaysInMonth } from 'date-fns';

export function useBilling() {
  const { org } = useOrg();
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPlans = useCallback(async () => {
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('rate_per_day');
    setPlans((data as SubscriptionPlan[]) || []);
    return (data as SubscriptionPlan[]) || [];
  }, []);

  const fetchInvoices = useCallback(async () => {
    if (!org) return [];
    setLoading(true);
    const { data } = await supabase
      .from('billing_invoices')
      .select('*, plan:subscription_plans(name, code, rate_per_day)')
      .eq('org_id', org.id)
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    setInvoices((data as BillingInvoice[]) || []);
    setLoading(false);
    return (data as BillingInvoice[]) || [];
  }, [org]);

  const generateMonthlyInvoice = useCallback(async (month: number, year: number) => {
    if (!org) return { error: { message: 'No org' } };

    const { data: existing } = await supabase
      .from('billing_invoices')
      .select('id')
      .eq('org_id', org.id)
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();

    if (existing) return { error: { message: 'Invoice already exists for this month' } };

    const { count: employeeCount } = await supabase
      .from('employees')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', org.id)
      .eq('employment_status', 'active');

    const { data: orgData } = await supabase
      .from('organizations')
      .select('plan_id, subscription_plans(rate_per_day, min_billing_amount)')
      .eq('id', org.id)
      .single();

    const ratePerDay = (orgData as any)?.subscription_plans?.rate_per_day || 1.0;
    const minBilling = (orgData as any)?.subscription_plans?.min_billing_amount || 500.0;
    const daysInMonth = getDaysInMonth(new Date(year, month - 1));
    const headcount = employeeCount || 0;

    const subtotalRaw = headcount * daysInMonth * ratePerDay;
    const minBillingApplied = subtotalRaw < minBilling;
    const subtotal = minBillingApplied ? minBilling : subtotalRaw;

    const dueDate = new Date(year, month, 7);
    const invoiceNumber = `WN-${year}${String(month).padStart(2, '0')}-${org.id.slice(0, 4).toUpperCase()}`;

    const { data, error } = await supabase
      .from('billing_invoices')
      .insert({
        org_id: org.id,
        plan_id: orgData?.plan_id,
        invoice_number: invoiceNumber,
        month,
        year,
        employee_count: headcount,
        days_in_month: daysInMonth,
        rate_per_day: ratePerDay,
        subtotal,
        min_billing_applied: minBillingApplied,
        gst_percent: 18,
        status: 'pending',
        due_date: dueDate.toISOString().split('T')[0],
      })
      .select()
      .single();

    if (!error && data) setInvoices((prev) => [data as BillingInvoice, ...prev]);
    return { data, error };
  }, [org]);

  const changePlan = useCallback(async (newPlanId: string) => {
    if (!org) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('organizations')
      .update({ plan_id: newPlanId })
      .eq('id', org.id)
      .select()
      .single();
    return { data, error };
  }, [org]);

  const calculateCurrentBill = useCallback(async () => {
    if (!org) return null;
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const daysInMonth = getDaysInMonth(now);
    const daysPassed = now.getDate();

    const { count: headcount } = await supabase
      .from('employees')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', org.id)
      .eq('employment_status', 'active');

    const { data: orgData } = await supabase
      .from('organizations')
      .select('plan_id, subscription_plans(rate_per_day, min_billing_amount, name)')
      .eq('id', org.id)
      .single();

    const rate = (orgData as any)?.subscription_plans?.rate_per_day || 1;
    const minBilling = (orgData as any)?.subscription_plans?.min_billing_amount || 500;

    const projectedSubtotal = (headcount || 0) * daysInMonth * rate;
    const subtotal = Math.max(projectedSubtotal, minBilling);
    const gst = subtotal * 0.18;
    const total = subtotal + gst;
    const accrued = (headcount || 0) * daysPassed * rate;

    return {
      month,
      year,
      headcount: headcount || 0,
      rate,
      daysInMonth,
      daysPassed,
      projectedSubtotal,
      minBillingApplied: projectedSubtotal < minBilling,
      subtotal,
      gst,
      total,
      accrued,
      planName: (orgData as any)?.subscription_plans?.name || 'Starter',
    };
  }, [org]);

  // ─── PhonePe Payment ──────────────────────────────────
  const initiatePayment = useCallback(async (invoiceId: string, amountInr: number) => {
    if (!org) return { error: 'No org' };

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) return { error: 'Not authenticated' };

    const redirectUrl = `${window.location.origin}/billing?payment_status=check&invoice_id=${invoiceId}`;

    const { data, error } = await supabase.functions.invoke('phonepe-payment', {
      body: {
        action: 'initiate',
        invoice_id: invoiceId,
        org_id: org.id,
        amount_inr: amountInr,
        redirect_url: redirectUrl,
      },
    });

    if (error) return { error: error.message };

    // Redirect user to PhonePe checkout
    if (data?.redirectUrl || data?.checkoutUrl) {
      window.location.href = data.redirectUrl || data.checkoutUrl;
    }

    return { data };
  }, [org]);

  const checkPaymentStatus = useCallback(async (merchantOrderId: string) => {
    if (!org) return { error: 'No org' };

    const { data, error } = await supabase.functions.invoke('phonepe-payment', {
      body: {
        action: 'check_status',
        merchant_order_id: merchantOrderId,
        org_id: org.id,
      },
    });

    if (error) return { error: error.message };
    return { data };
  }, [org]);

  return {
    invoices,
    plans,
    loading,
    fetchInvoices,
    fetchPlans,
    generateMonthlyInvoice,
    changePlan,
    calculateCurrentBill,
    initiatePayment,
    checkPaymentStatus,
  };
}
