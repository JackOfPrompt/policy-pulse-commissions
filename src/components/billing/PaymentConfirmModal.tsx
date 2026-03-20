import React from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { BillingInvoice } from '@/types';
import { format } from 'date-fns';

interface PaymentConfirmModalProps {
  invoice: BillingInvoice;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}

const PaymentConfirmModal: React.FC<PaymentConfirmModalProps> = ({
  invoice, open, onClose, onConfirm, loading,
}) => {
  const monthLabel = format(new Date(invoice.year, invoice.month - 1), 'MMMM yyyy');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Confirm Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Invoice</span>
            <span className="font-mono text-xs">{invoice.invoice_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Period</span>
            <span>{monthLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Employees</span>
            <span>{invoice.employee_count}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>₹{invoice.subtotal?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">GST ({invoice.gst_percent}%)</span>
            <span>₹{invoice.gst_amount?.toLocaleString('en-IN')}</span>
          </div>
          <hr className="border-border" />
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span className="text-primary">₹{invoice.total_amount?.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5F259F] text-white font-bold text-sm shrink-0">
            P
          </div>
          <div>
            <p className="font-medium text-foreground">Pay securely via PhonePe</p>
            <p>UPI • Cards • Netbanking • Wallets</p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={loading} className="bg-[#5F259F] hover:bg-[#4a1d7a]">
            {loading ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Connecting...</>
            ) : (
              <>Pay Now →</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentConfirmModal;
