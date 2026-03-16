import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export const API_URL = "/api";

export interface User {
  id: string;
  fullName: string;
  username: string;
  role: "ADMIN" | "EMPLOYEE" | "TEAM_LEAD";
  email?: string;
  phone?: string;
  department?: string;
  jobTitle?: string;
  address?: string;
  status?: string;
  joinDate?: string;
  mustChangePassword?: boolean;
  teamLead?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  logId: string | null;
  isAdmin: boolean;
  isTeamLead: boolean;
  isLoading: boolean;
  isFirstLoginToday: boolean;
  mustChangePassword: boolean;
  clearFirstLoginFlag: () => void;
  login: (username: string, password: string) => Promise<{ success: boolean; role?: string; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,               setUser]               = useState<User | null>(null);
  const [token,              setToken]              = useState<string | null>(null);
  const [logId,              setLogId]              = useState<string | null>(null);
  const [isLoading,          setIsLoading]          = useState(true);
  const [isFirstLoginToday,  setIsFirstLoginToday]  = useState(false);
  const [mustChangePwd,      setMustChangePwd]      = useState(false);

  useEffect(() => {
    const t = localStorage.getItem("nw_token");
    const u = localStorage.getItem("nw_user");
    const l = localStorage.getItem("nw_logId");
    if (t && u) {
      const parsed = JSON.parse(u) as User;
      setToken(t); setUser(parsed); setLogId(l);
      setMustChangePwd(parsed.mustChangePassword ?? false);
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    try {
      const res  = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.message };
      localStorage.setItem("nw_token", data.token);
      localStorage.setItem("nw_user",  JSON.stringify(data.user));
      localStorage.setItem("nw_logId", data.logId);
      setToken(data.token);
      setUser(data.user);
      setLogId(data.logId);
      setMustChangePwd(data.mustChangePassword ?? false);
      if (data.isFirstLoginToday && data.user.role !== "ADMIN") {
        setIsFirstLoginToday(true);
      }
      return { success: true, role: data.user.role };
    } catch {
      return { success: false, error: "Network error. Is the backend running on port 5000?" };
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ logId }),
      });
    } catch {}
    localStorage.removeItem("nw_token");
    localStorage.removeItem("nw_user");
    localStorage.removeItem("nw_logId");
    setToken(null); setUser(null); setLogId(null);
    setIsFirstLoginToday(false);
    setMustChangePwd(false);
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem("nw_user", JSON.stringify(updated));
    if (data.mustChangePassword !== undefined) setMustChangePwd(data.mustChangePassword);
  };

  const clearFirstLoginFlag = () => setIsFirstLoginToday(false);

  return (
    <AuthContext.Provider value={{
      user, token, logId,
      isAdmin:      user?.role === "ADMIN",
      isTeamLead:   user?.role === "TEAM_LEAD",
      isLoading,
      isFirstLoginToday,
      mustChangePassword: mustChangePwd,
      clearFirstLoginFlag,
      login, logout, updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
