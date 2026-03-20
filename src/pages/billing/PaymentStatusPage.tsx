import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { usePhonePeBilling, PaymentResult } from '@/hooks/usePhonePeBilling';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';

const PaymentStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkPaymentStatus } = usePhonePeBilling();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [checking, setChecking] = useState(true);

  const merchantOrderId = searchParams.get('order');

  useEffect(() => {
    if (!merchantOrderId) { navigate('/billing'); return; }

    let attempts = 0;
    const poll = async () => {
      const res = await checkPaymentStatus(merchantOrderId);
      setResult(res);
      if (['COMPLETED', 'FAILED', 'EXPIRED'].includes(res?.state || '')) {
        setChecking(false);
      } else if (attempts < 5) {
        attempts++;
        setTimeout(poll, 3000);
      } else {
        setChecking(false);
      }
    };
    poll();
  }, [merchantOrderId]);

  return (
    <AppShell>
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center space-y-6">
            {checking ? (
              <>
                <Loader2 className="h-20 w-20 mx-auto text-primary animate-spin" />
                <h2 className="text-xl font-bold">Verifying Payment</h2>
                <p className="text-muted-foreground text-sm">
                  Please wait while we confirm your payment with PhonePe...
                </p>
                <div className="flex justify-center gap-1">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="w-2 h-2 rounded-full bg-primary animate-bounce"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Do not close this page</p>
              </>
            ) : result?.state === 'COMPLETED' ? (
              <>
                <CheckCircle className="h-20 w-20 mx-auto text-emerald-500" />
                <h2 className="text-xl font-bold">Payment Successful!</h2>
                <p className="text-muted-foreground text-sm">
                  Your WorkNest subscription has been activated.
                </p>
                {result.payment_details && (
                  <div className="rounded-xl bg-muted/50 p-4 space-y-2 text-sm text-left">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Transaction ID</span>
                      <span className="font-mono text-xs">{result.payment_details.transactionId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount Paid</span>
                      <span className="font-bold text-emerald-600">
                        ₹{(result.payment_details.amount / 100).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Payment Mode</span>
                      <span>{result.payment_details.paymentMode}</span>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Button className="w-full" onClick={() => navigate('/billing')}>
                    Back to Billing
                  </Button>
                  <Button variant="ghost" className="w-full" onClick={() => navigate('/dashboard')}>
                    Go to Dashboard
                  </Button>
                </div>
              </>
            ) : (
              <>
                <XCircle className="h-20 w-20 mx-auto text-destructive" />
                <h2 className="text-xl font-bold">
                  {result?.state === 'EXPIRED' ? 'Session Expired' : 'Payment Failed'}
                </h2>
                <p className="text-muted-foreground text-sm">
                  No amount has been deducted.
                </p>
                <Button className="w-full" onClick={() => navigate('/billing')}>
                  Try Again
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};

export default PaymentStatusPage;
