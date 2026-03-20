import React from 'react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import HRExitView from '@/components/exit/HRExitView';
import EmployeeExitView from '@/components/exit/EmployeeExitView';

const ExitPage = () => {
  const { role } = useAuth();
  const isHR = ['super_admin', 'hr_admin'].includes(role || '');

  return (
    <AppShell>
      <PageHeader
        title="Exit Management"
        description={isHR ? 'Manage employee separations and exit processes' : 'Resignation and exit information'}
      />
      {isHR ? <HRExitView /> : <EmployeeExitView />}
    </AppShell>
  );
};

export default ExitPage;
