import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import HRPerformanceView from '@/components/performance/HRPerformanceView';
import EmployeePerformanceView from '@/components/performance/EmployeePerformanceView';

const PerformancePage = () => {
  const { role } = useAuth();
  const isHR = ['super_admin', 'hr_admin'].includes(role || '');

  return (
    <AppShell>
      <PageHeader
        title="Performance & OKRs"
        description={isHR ? 'Manage performance cycles, goals and reviews' : 'Track your goals and performance reviews'}
      />
      {isHR ? <HRPerformanceView /> : <EmployeePerformanceView />}
    </AppShell>
  );
};

export default PerformancePage;
