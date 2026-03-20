import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import GroupAdminShell from './GroupAdminShell';

export default function GroupAdminGuard() {
  const { isGroupAdmin, isLoading } = useAuth();
  if (isLoading) return <LoadingSpinner />;
  if (!isGroupAdmin) return <Navigate to="/dashboard" replace />;
  return (
    <GroupAdminShell>
      <Outlet />
    </GroupAdminShell>
  );
}
