import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle } from 'lucide-react';
import type { PaymentStatus } from '@/hooks/usePhonePeBilling';
import type { BillingInvoice } from '@/types';

interface PayNowButtonProps {
  invoice: BillingInvoice;
  paymentStatus: PaymentStatus;
  onClick: () => void;
}

const PayNowButton: React.FC<PayNowButtonProps> = ({ invoice, paymentStatus, onClick }) => {
  if (invoice.status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 font-medium text-sm">
        <CheckCircle className="h-4 w-4" /> Paid
      </span>
    );
  }

  if (invoice.status === 'waived') {
    return <span className="text-muted-foreground text-sm">Waived</span>;
  }

  const isLoading = paymentStatus === 'initiating' || paymentStatus === 'redirecting';

  return (
    <Button
      size="sm"
      onClick={onClick}
      disabled={isLoading}
      className="bg-[#5F259F] hover:bg-[#4a1d7a] text-white"
    >
      {isLoading ? (
        <><Loader2 className="mr-1 h-3 w-3 animate-spin" />{paymentStatus === 'initiating' ? 'Connecting...' : 'Opening...'}</>
      ) : (
        <>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#5F259F] text-[10px] font-bold mr-1">P</span>
          Pay ₹{invoice.total_amount?.toLocaleString('en-IN')}
        </>
      )}
    </Button>
  );
};

export default PayNowButton;
