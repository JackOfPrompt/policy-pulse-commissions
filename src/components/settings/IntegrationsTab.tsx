import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Plug, CreditCard, Mail, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

const integrations = [
  {
    name: 'Razorpay',
    description: 'Payment gateway for invoice collection and payroll disbursement',
    icon: CreditCard,
    status: 'coming_soon' as const,
  },
  {
    name: 'Email (SMTP)',
    description: 'Send payslips, leave approvals, and announcements via email',
    icon: Mail,
    status: 'coming_soon' as const,
  },
  {
    name: 'Slack',
    description: 'Send notifications to Slack channels for leave, attendance & announcements',
    icon: MessageSquare,
    status: 'coming_soon' as const,
  },
];

const IntegrationsTab: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            Integrations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-6">
            Connect WorkNest with third-party services to extend functionality.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {integrations.map((integration) => (
              <Card key={integration.name}>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <integration.icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{integration.name}</p>
                      <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{integration.description}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled
                    onClick={() => toast.info('Coming soon!')}
                  >
                    Configure
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default IntegrationsTab;
