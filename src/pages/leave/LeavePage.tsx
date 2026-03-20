import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import EmployeeLeaveView from '@/components/leave/EmployeeLeaveView';
import NewHRLeaveView from '@/components/leave/NewHRLeaveView';

const LeavePage = () => {
  const { orgUser } = useAuth();
  const isHR = orgUser?.role && ['super_admin', 'hr_admin'].includes(orgUser.role);

  return (
    <AppShell>
      <PageHeader
        title="Leave Management"
        description={isHR ? 'Manage team leave requests' : 'Apply and track your leaves'}
      />
      {isHR ? <NewHRLeaveView /> : <EmployeeLeaveView />}
    </AppShell>
  );
};

export default LeavePage;
