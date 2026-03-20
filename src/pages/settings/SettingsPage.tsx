import React from 'react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import { useAuth } from '@/context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProfileTab from '@/components/settings/ProfileTab';
import OrganizationTab from '@/components/settings/OrganizationTab';
import WorkPolicyTab from '@/components/settings/WorkPolicyTab';
import DepartmentsTab from '@/components/settings/DepartmentsTab';
import UsersRolesTab from '@/components/settings/UsersRolesTab';
import IntegrationsTab from '@/components/settings/IntegrationsTab';

const settingsTabs = [
  { value: 'profile', label: 'My Profile', roles: ['super_admin', 'hr_admin', 'manager', 'employee'] },
  { value: 'organization', label: 'Organization', roles: ['super_admin', 'hr_admin'] },
  { value: 'work_policy', label: 'Work Policy', roles: ['super_admin', 'hr_admin'] },
  { value: 'departments', label: 'Departments', roles: ['super_admin', 'hr_admin'] },
  { value: 'users', label: 'Users & Roles', roles: ['super_admin', 'hr_admin'] },
  { value: 'integrations', label: 'Integrations', roles: ['super_admin'] },
];

const SettingsPage: React.FC = () => {
  const { role } = useAuth();

  const visibleTabs = settingsTabs.filter((tab) => role && tab.roles.includes(role));
  const defaultTab = visibleTabs[0]?.value || 'profile';

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Settings" description="Manage your profile and organization settings" />
        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList className="flex-wrap">
            {visibleTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="profile"><ProfileTab /></TabsContent>
          <TabsContent value="organization"><OrganizationTab /></TabsContent>
          <TabsContent value="work_policy"><WorkPolicyTab /></TabsContent>
          <TabsContent value="departments"><DepartmentsTab /></TabsContent>
          <TabsContent value="users"><UsersRolesTab /></TabsContent>
          <TabsContent value="integrations"><IntegrationsTab /></TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
};

export default SettingsPage;
