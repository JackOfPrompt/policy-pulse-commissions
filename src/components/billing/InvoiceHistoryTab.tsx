import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useBilling } from '@/hooks/useBilling';
import { usePhonePeBilling } from '@/hooks/usePhonePeBilling';
import { useAuth } from '@/context/AuthContext';
import { BillingInvoice } from '@/types';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { FileText, Plus, Printer, CreditCard } from 'lucide-react';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import PayNowButton from '@/components/billing/PayNowButton';
import PaymentConfirmModal from '@/components/billing/PaymentConfirmModal';

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  waived: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

const InvoiceHistoryTab: React.FC = () => {
  const { invoices, loading, fetchInvoices, generateMonthlyInvoice } = useBilling();
  const {
    paymentStatus, error: payError,
    initiatePayment, resumePendingSession, resetPayment,
  } = usePhonePeBilling();
  const { org } = useAuth();

  const [selectedInvoice, setSelectedInvoice] = useState<BillingInvoice | null>(null);
  const [payInvoice, setPayInvoice] = useState<BillingInvoice | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);

  useEffect(() => {
    fetchInvoices();
    // Resume if returning from PhonePe
    const stored = sessionStorage.getItem('phonepay_order');
    if (stored) {
      resumePendingSession().then(result => {
        if (result?.state === 'COMPLETED') {
          toast.success('Payment confirmed! Invoice marked as paid.');
          fetchInvoices();
        }
      });
    }
  }, [fetchInvoices]);

  const handleGenerate = async () => {
    setGenerating(true);
    const now = new Date();
    const { error } = await generateMonthlyInvoice(now.getMonth() + 1, now.getFullYear());
    if (error) toast.error((error as any).message || 'Failed to generate invoice');
    else toast.success('Invoice generated');
    setGenerating(false);
  };

  const handlePayNow = async () => {
    if (!payInvoice) return;
    setConfirmOpen(false);

    const { success, redirectUrl } = await initiatePayment(payInvoice);

    if (!success) {
      toast.error(payError || 'Payment initiation failed. Please try again.');
      resetPayment();
      return;
    }

    if (redirectUrl) {
      toast.info('Redirecting to PhonePe...');
      setTimeout(() => { window.location.href = redirectUrl; }, 600);
    }
  };

  const monthLabel = (month: number, year: number) =>
    format(new Date(year, month - 1), 'MMM yyyy');

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Invoices</h3>
        <Button onClick={handleGenerate} disabled={generating} size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Generate Invoice
        </Button>
      </div>

      {invoices.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices yet" description="Generate your first invoice for the current month." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice No</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Employees</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                    <TableCell>{monthLabel(inv.month, inv.year)}</TableCell>
                    <TableCell className="text-right">{inv.employee_count}</TableCell>
                    <TableCell className="text-right font-semibold">₹{inv.total_amount?.toLocaleString('en-IN') || '—'}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[inv.status] || ''} variant="secondary">
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{inv.due_date ? format(new Date(inv.due_date), 'dd MMM yyyy') : '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {(inv.status === 'pending' || inv.status === 'overdue') ? (
                          <PayNowButton
                            invoice={inv}
                            paymentStatus={paymentStatus}
                            onClick={() => { setPayInvoice(inv); setConfirmOpen(true); }}
                          />
                        ) : (
                          <PayNowButton invoice={inv} paymentStatus="idle" onClick={() => {}} />
                        )}
                        <Button variant="ghost" size="sm" onClick={() => setSelectedInvoice(inv)}>
                          View
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Payment Confirm Modal */}
      {payInvoice && (
        <PaymentConfirmModal
          invoice={payInvoice}
          open={confirmOpen}
          onClose={() => { setConfirmOpen(false); setPayInvoice(null); }}
          onConfirm={handlePayNow}
          loading={paymentStatus === 'initiating'}
        />
      )}

      {/* Invoice Detail Modal */}
      <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Invoice</span>
              <Button variant="ghost" size="sm" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4 text-sm font-mono">
              <div className="flex justify-between">
                <div>
                  <p className="text-lg font-bold font-sans">WORKNEST</p>
                  <p className="text-xs text-muted-foreground">Tax Invoice</p>
                </div>
                <p className="text-lg font-bold font-sans text-primary">INVOICE</p>
              </div>

              <div className="rounded border p-3 space-y-1 bg-muted/30">
                <p className="font-sans font-medium">Bill To:</p>
                <p>{org?.name}</p>
                {org?.address && <p>{org.address}, {org.city} - {org.pincode}</p>}
                {org?.gstin && <p>GSTIN: {org.gstin}</p>}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Invoice No: </span>
                  <span>{selectedInvoice.invoice_number}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Date: </span>
                  <span>{format(new Date(selectedInvoice.created_at), 'dd MMM yyyy')}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Period: </span>
                  <span>{monthLabel(selectedInvoice.month, selectedInvoice.year)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Due: </span>
                  <span>{selectedInvoice.due_date ? format(new Date(selectedInvoice.due_date), 'dd MMM yyyy') : '—'}</span>
                </div>
              </div>

              <hr className="border-border" />

              <div className="space-y-2">
                <p className="font-sans font-medium">HRMS SaaS Subscription</p>
                <p className="text-xs text-muted-foreground">
                  {selectedInvoice.employee_count} employees × {selectedInvoice.days_in_month} days × ₹{selectedInvoice.rate_per_day}/day
                </p>
                {selectedInvoice.min_billing_applied && (
                  <p className="text-xs text-warning">Minimum billing adjustment applied</p>
                )}
              </div>

              <hr className="border-border" />

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{selectedInvoice.subtotal?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST @ {selectedInvoice.gst_percent}%</span>
                  <span>₹{selectedInvoice.gst_amount?.toLocaleString('en-IN') || '—'}</span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between font-bold text-base font-sans">
                  <span>TOTAL DUE</span>
                  <span className="text-primary">₹{selectedInvoice.total_amount?.toLocaleString('en-IN') || '—'}</span>
                </div>
              </div>

              <div className="rounded border p-2 bg-muted/30 text-xs space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Payment Status:</span>
                  <Badge className={statusColors[selectedInvoice.status]} variant="secondary">
                    {selectedInvoice.status}
                  </Badge>
                </div>
                {selectedInvoice.status === 'paid' && selectedInvoice.paid_at && (
                  <p>Paid on {format(new Date(selectedInvoice.paid_at), 'dd MMM yyyy')}
                    {selectedInvoice.phonepe_payment_id && ` | Payment ID: ${selectedInvoice.phonepe_payment_id}`}
                    {selectedInvoice.razorpay_payment_id && ` | Payment ID: ${selectedInvoice.razorpay_payment_id}`}
                  </p>
                )}
              </div>

              <p className="text-center text-xs text-muted-foreground">WorkNest HRMS | support@worknest.in</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InvoiceHistoryTab;
