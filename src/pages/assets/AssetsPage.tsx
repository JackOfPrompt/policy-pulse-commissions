import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import HRAssetsView from '@/components/assets/HRAssetsView';
import EmployeeAssetsView from '@/components/assets/EmployeeAssetsView';

const AssetsPage = () => {
  const { role } = useAuth();
  const isHR = ['super_admin', 'hr_admin'].includes(role || '');

  return (
    <AppShell>
      <PageHeader title="Assets" description="Track and manage company assets" />
      {isHR ? <HRAssetsView /> : <EmployeeAssetsView />}
    </AppShell>
  );
};

export default AssetsPage;
