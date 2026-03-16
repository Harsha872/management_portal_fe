import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { DashboardLayout }  from "@/components/DashboardLayout";
import { ProtectedRoute }   from "@/components/ProtectedRoute";
import { AuthPage }           from "@/pages/AuthPage";
import { ProfilePage }        from "@/pages/ProfilePage";
import { ChangePasswordPage } from "@/pages/ChangePasswordPage";
import { EmployeesPage }      from "@/pages/EmployeesPage";
import { AdminDashboard }     from "@/pages/admin-dashboard";
import { EmployeeDashboard }  from "@/pages/employee-dashboard";
import { TeamLeadDashboard }  from "@/pages/teamlead-dashboard";
import { SprintsPage }        from "@/pages/sprints-page";
import { TasksPage }          from "@/pages/tasks-page";
import { WorkLogsPage }       from "@/pages/work-logs-page";
import { LeavePage }          from "@/pages/leave-page";
import { TicketsPage }        from "@/pages/tickets-page";
import { MessagesPage }       from "@/pages/messages-page";
import { ReportsPage }        from "@/pages/reports-page";
import { SettingsPage }       from "@/pages/settings-page";
import { TeamsPage }          from "@/pages/teams-page";
import { HistoryPage }        from "@/pages/history-page";

function RootRedirect() {
  const { user, isLoading, mustChangePassword } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (mustChangePassword) return <Navigate to="/change-password-required" replace />;
  if (user.role === "ADMIN")     return <Navigate to="/admin"     replace />;
  if (user.role === "TEAM_LEAD") return <Navigate to="/teamlead"  replace />;
  return <Navigate to="/employee" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/"      element={<RootRedirect />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/change-password-required" element={<ChangePasswordPage forced />} />

      <Route path="/admin" element={<ProtectedRoute requiredRole="ADMIN"><DashboardLayout /></ProtectedRoute>}>
        <Route index                  element={<AdminDashboard />} />
        <Route path="employees"       element={<EmployeesPage />} />
        <Route path="teams"           element={<TeamsPage />} />
        <Route path="sprints"         element={<SprintsPage />} />
        <Route path="tasks"           element={<TasksPage />} />
        <Route path="work-logs"       element={<WorkLogsPage />} />
        <Route path="leave"           element={<LeavePage />} />
        <Route path="tickets"         element={<TicketsPage />} />
        <Route path="messages"        element={<MessagesPage />} />
        <Route path="reports"         element={<ReportsPage />} />
        <Route path="history"         element={<HistoryPage />} />
        <Route path="settings"        element={<SettingsPage />} />
        <Route path="profile"         element={<ProfilePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="/teamlead" element={<ProtectedRoute requiredRole="TEAM_LEAD"><DashboardLayout /></ProtectedRoute>}>
        <Route index                  element={<TeamLeadDashboard />} />
        <Route path="teams"           element={<TeamsPage />} />
        <Route path="tasks"           element={<TasksPage />} />
        <Route path="work-logs"       element={<WorkLogsPage />} />
        <Route path="tickets"         element={<TicketsPage />} />
        <Route path="leave"           element={<LeavePage />} />
        <Route path="messages"        element={<MessagesPage />} />
        <Route path="history"         element={<HistoryPage />} />
        <Route path="reports"         element={<ReportsPage />} />
        <Route path="settings"        element={<SettingsPage />} />
        <Route path="profile"         element={<ProfilePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="/employee" element={<ProtectedRoute requiredRole="EMPLOYEE"><DashboardLayout /></ProtectedRoute>}>
        <Route index                  element={<EmployeeDashboard />} />
        <Route path="teams"           element={<TeamsPage />} />
        <Route path="sprints"         element={<SprintsPage />} />
        <Route path="tasks"           element={<TasksPage />} />
        <Route path="work-logs"       element={<WorkLogsPage />} />
        <Route path="leave"           element={<LeavePage />} />
        <Route path="messages"        element={<MessagesPage />} />
        <Route path="history"         element={<HistoryPage />} />
        <Route path="settings"        element={<SettingsPage />} />
        <Route path="profile"         element={<ProfilePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
