import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import type { BillingInvoice } from '@/types';

export type PaymentStatus =
  | 'idle'
  | 'initiating'
  | 'redirecting'
  | 'checking'
  | 'paid'
  | 'failed'
  | 'expired';

export interface PaymentSession {
  merchant_order_id: string;
  phonepe_order_id?: string;
  redirect_url: string;
  amount_inr: number;
  invoice_number: string;
}

export interface PaymentResult {
  state: 'COMPLETED' | 'FAILED' | 'PENDING' | 'EXPIRED';
  status: string;
  payment_details?: {
    transactionId: string;
    paymentMode: string;
    amount: number;
  };
}

export function usePhonePeBilling() {
  const { org } = useOrg();
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('idle');
  const [currentSession, setCurrentSession] = useState<PaymentSession | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initiatePayment = useCallback(async (
    invoice: BillingInvoice
  ): Promise<{ success: boolean; redirectUrl?: string }> => {
    setPaymentStatus('initiating');
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        'phonepay-initiate',
        { body: { invoice_id: invoice.id, org_id: org!.id } }
      );

      if (fnError || !data?.success) {
        const msg = data?.error || fnError?.message || 'Payment initiation failed';
        setError(msg);
        setPaymentStatus('failed');
        return { success: false };
      }

      const session: PaymentSession = {
        merchant_order_id: data.merchant_order_id,
        phonepe_order_id:  data.phonepe_order_id,
        redirect_url:      data.redirect_url,
        amount_inr:        data.amount_inr,
        invoice_number:    data.invoice_number,
      };

      setCurrentSession(session);
      setPaymentStatus('redirecting');

      sessionStorage.setItem('phonepay_order', JSON.stringify({
        merchant_order_id: session.merchant_order_id,
        invoice_id:        invoice.id,
        org_id:            org!.id,
      }));

      return { success: true, redirectUrl: session.redirect_url };

    } catch (err: any) {
      setError(err.message);
      setPaymentStatus('failed');
      return { success: false };
    }
  }, [org]);

  const checkPaymentStatus = useCallback(async (
    merchantOrderId: string
  ): Promise<PaymentResult | null> => {
    setPaymentStatus('checking');

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        'phonepay-status',
        { body: { merchant_order_id: merchantOrderId, org_id: org!.id } }
      );

      if (fnError || !data) {
        setError(fnError?.message || 'Status check failed');
        setPaymentStatus('failed');
        return null;
      }

      const result: PaymentResult = {
        state:           data.state,
        status:          data.status,
        payment_details: data.payment_details,
      };

      setPaymentResult(result);

      if (data.state === 'COMPLETED') {
        setPaymentStatus('paid');
        sessionStorage.removeItem('phonepay_order');
      } else if (data.state === 'FAILED') {
        setPaymentStatus('failed');
        setError('Payment failed. Please try again.');
      } else if (data.state === 'EXPIRED') {
        setPaymentStatus('expired');
        setError('Session expired. Please initiate a new payment.');
      }

      return result;

    } catch (err: any) {
      setError(err.message);
      setPaymentStatus('failed');
      return null;
    }
  }, [org]);

  const resumePendingSession = useCallback(async () => {
    const stored = sessionStorage.getItem('phonepay_order');
    if (!stored) return null;
    const { merchant_order_id } = JSON.parse(stored);
    return checkPaymentStatus(merchant_order_id);
  }, [checkPaymentStatus]);

  const fetchPaymentSessions = useCallback(async () => {
    if (!org) return [];
    const { data } = await supabase
      .from('payment_sessions')
      .select(`*, invoice:billing_invoices(invoice_number, month, year, total_amount)`)
      .eq('org_id', org.id)
      .order('created_at', { ascending: false })
      .limit(20);
    return data || [];
  }, [org]);

  const resetPayment = useCallback(() => {
    setPaymentStatus('idle');
    setCurrentSession(null);
    setPaymentResult(null);
    setError(null);
  }, []);

  return {
    paymentStatus, currentSession, paymentResult, error,
    initiatePayment, checkPaymentStatus,
    resumePendingSession, fetchPaymentSessions, resetPayment,
  };
}
