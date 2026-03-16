import { Navigate } from "react-router";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "ADMIN" | "EMPLOYEE" | "TEAM_LEAD";
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, isLoading, mustChangePassword } = useAuth();

  if (isLoading) return null;

  if (!user) return <Navigate to="/login" replace />;

  if (mustChangePassword) {
    return <Navigate to="/change-password-required" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    if (user.role === "ADMIN")      return <Navigate to="/admin"     replace />;
    if (user.role === "TEAM_LEAD")  return <Navigate to="/teamlead"  replace />;
    return <Navigate to="/employee" replace />;
  }

  return <>{children}</>;
}
