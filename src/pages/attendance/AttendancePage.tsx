import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import MyAttendanceView from '@/components/attendance/MyAttendanceView';
import HRAttendanceView from '@/components/attendance/HRAttendanceView';

const AttendancePage = () => {
  const { orgUser } = useAuth();
  const isHR = orgUser?.role && ['super_admin', 'hr_admin'].includes(orgUser.role);
  const isManager = orgUser?.role === 'manager';

  return (
    <AppShell>
      <PageHeader
        title="Attendance"
        description={isHR || isManager ? 'Team attendance overview' : 'Track your daily attendance'}
      />
      {isHR || isManager ? <HRAttendanceView /> : <MyAttendanceView />}
    </AppShell>
  );
};

export default AttendancePage;
