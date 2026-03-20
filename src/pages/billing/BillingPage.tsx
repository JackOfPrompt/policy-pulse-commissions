import React from 'react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import { Navigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CurrentBillTab from '@/components/billing/CurrentBillTab';
import InvoiceHistoryTab from '@/components/billing/InvoiceHistoryTab';
import PlanSubscriptionTab from '@/components/billing/PlanSubscriptionTab';

const BillingPage: React.FC = () => {
  const { role } = useAuth();

  if (role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Billing & Subscription" description="Manage invoices, plans, and billing details" />
        <Tabs defaultValue="current_bill" className="space-y-4">
          <TabsList>
            <TabsTrigger value="current_bill">Current Bill</TabsTrigger>
            <TabsTrigger value="invoices">Invoice History</TabsTrigger>
            <TabsTrigger value="plan">Plan & Subscription</TabsTrigger>
          </TabsList>
          <TabsContent value="current_bill">
            <CurrentBillTab />
          </TabsContent>
          <TabsContent value="invoices">
            <InvoiceHistoryTab />
          </TabsContent>
          <TabsContent value="plan">
            <PlanSubscriptionTab />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
};

export default BillingPage;
