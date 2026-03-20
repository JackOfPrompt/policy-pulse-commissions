import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { OrgProvider } from "@/context/OrgContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

import LandingPage from "@/pages/landing/LandingPage";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import OnboardingPage from "@/pages/onboarding/OnboardingPage";
import DashboardPage from "@/pages/dashboard/DashboardPage";
import EmployeesPage from "@/pages/employees/EmployeesPage";
import EmployeeDetailPage from "@/pages/employees/EmployeeDetailPage";
import AddEmployeePage from "@/pages/employees/AddEmployeePage";
import AttendancePage from "@/pages/attendance/AttendancePage";
import LeavePage from "@/pages/leave/LeavePage";
import PayrollPage from "@/pages/payroll/PayrollPage";
import AssetsPage from "@/pages/assets/AssetsPage";
import PerformancePage from "@/pages/performance/PerformancePage";
import AnnouncementsPage from "@/pages/announcements/AnnouncementsPage";
import SettingsPage from "@/pages/settings/SettingsPage";
import NotFound from "@/pages/NotFound";
import ExitPage from "@/pages/exit/ExitPage";
import BillingPage from "@/pages/billing/BillingPage";
import PaymentStatusPage from "@/pages/billing/PaymentStatusPage";

// Group admin pages
import GroupAdminGuard from "@/components/group/GroupAdminGuard";
import GroupDashboardPage from "@/pages/group/GroupDashboardPage";
import GroupSubsidiariesPage from "@/pages/group/GroupSubsidiariesPage";
import SubsidiaryDetailPage from "@/pages/group/SubsidiaryDetailPage";
import GroupEmployeesPage from "@/pages/group/GroupEmployeesPage";
import GroupAttendancePage from "@/pages/group/GroupAttendancePage";
import GroupTransfersPage from "@/pages/group/GroupTransfersPage";
import GroupPoliciesPage from "@/pages/group/GroupPoliciesPage";
import GroupAnnouncementsPage from "@/pages/group/GroupAnnouncementsPage";
import GroupBillingPage from "@/pages/group/GroupBillingPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <OrgProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/employees" element={<ProtectedRoute><EmployeesPage /></ProtectedRoute>} />
              <Route path="/employees/add" element={<ProtectedRoute><AddEmployeePage /></ProtectedRoute>} />
              <Route path="/employees/:id" element={<ProtectedRoute><EmployeeDetailPage /></ProtectedRoute>} />
              <Route path="/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
              <Route path="/leave" element={<ProtectedRoute><LeavePage /></ProtectedRoute>} />
              <Route path="/payroll" element={<ProtectedRoute><PayrollPage /></ProtectedRoute>} />
              <Route path="/assets" element={<ProtectedRoute><AssetsPage /></ProtectedRoute>} />
              <Route path="/performance" element={<ProtectedRoute><PerformancePage /></ProtectedRoute>} />
              <Route path="/announcements" element={<ProtectedRoute><AnnouncementsPage /></ProtectedRoute>} />
              <Route path="/settings/*" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              <Route path="/exit" element={<ProtectedRoute><ExitPage /></ProtectedRoute>} />
              <Route path="/billing" element={<ProtectedRoute><BillingPage /></ProtectedRoute>} />
              <Route path="/billing/payment-status" element={<ProtectedRoute><PaymentStatusPage /></ProtectedRoute>} />

              {/* Group admin routes */}
              <Route path="/group" element={<GroupAdminGuard />}>
                <Route path="dashboard" element={<GroupDashboardPage />} />
                <Route path="subsidiaries" element={<GroupSubsidiariesPage />} />
                <Route path="subsidiaries/:orgId" element={<SubsidiaryDetailPage />} />
                <Route path="employees" element={<GroupEmployeesPage />} />
                <Route path="attendance" element={<GroupAttendancePage />} />
                <Route path="transfers" element={<GroupTransfersPage />} />
                <Route path="policies" element={<GroupPoliciesPage />} />
                <Route path="announcements" element={<GroupAnnouncementsPage />} />
                <Route path="billing" element={<GroupBillingPage />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </OrgProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
