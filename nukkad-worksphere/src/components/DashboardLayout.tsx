import { useState, useEffect, useCallback } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router";
import {
  LayoutDashboard, CheckSquare, Clock, Briefcase, Users,
  BarChart3, Settings, User, Bell, Menu, X, Zap, Ticket,
  LogOut, KeyRound, MessageSquare, ChevronRight, UsersRound, History,
} from "lucide-react";
import { Button }  from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge }   from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth, API_URL } from "@/context/AuthContext";

interface Notification {
  _id: string; title: string; body: string; link: string;
  read: boolean; type: string; createdAt: string;
}

const ADMIN_NAV = [
  { name: "Dashboard",  href: "/admin",           icon: LayoutDashboard },
  { name: "Employees",  href: "/admin/employees", icon: Users },
  { name: "Teams",      href: "/admin/teams",     icon: UsersRound },
  { name: "Sprints",    href: "/admin/sprints",   icon: Zap },
  { name: "Tasks",      href: "/admin/tasks",     icon: CheckSquare },
  { name: "Work Logs",  href: "/admin/work-logs", icon: Clock },
  { name: "Leave",      href: "/admin/leave",     icon: Briefcase },
  { name: "Tickets",    href: "/admin/tickets",   icon: Ticket },
  { name: "Messages",   href: "/admin/messages",  icon: MessageSquare },
  { name: "Reports",    href: "/admin/reports",   icon: BarChart3 },
  { name: "History",    href: "/admin/history",   icon: History },
  { name: "Settings",   href: "/admin/settings",  icon: Settings },
  { name: "Profile",    href: "/admin/profile",   icon: User },
];

const EMP_NAV = [
  { name: "Dashboard",  href: "/employee",           icon: LayoutDashboard },
  { name: "Teams",      href: "/employee/teams",     icon: UsersRound },
  { name: "Sprints",    href: "/employee/sprints",   icon: Zap },
  { name: "Tasks",      href: "/employee/tasks",     icon: CheckSquare },
  { name: "Work Logs",  href: "/employee/work-logs", icon: Clock },
  { name: "Leave",      href: "/employee/leave",     icon: Briefcase },
  { name: "Tickets",    href: "/employee/tickets",   icon: Ticket },
  { name: "Messages",   href: "/employee/messages",  icon: MessageSquare },
  { name: "History",    href: "/employee/history",   icon: History },
  { name: "Settings",   href: "/employee/settings",  icon: Settings },
  { name: "Profile",    href: "/employee/profile",   icon: User },
];

const TEAMLEAD_NAV = [
  { name: "Dashboard",  href: "/teamlead",           icon: LayoutDashboard },
  { name: "Teams",      href: "/teamlead/teams",     icon: UsersRound },
  { name: "Tasks",      href: "/teamlead/tasks",     icon: CheckSquare },
  { name: "Work Logs",  href: "/teamlead/work-logs", icon: Clock },
  { name: "Tickets",    href: "/teamlead/tickets",   icon: Ticket },
  { name: "Leave",      href: "/teamlead/leave",     icon: Briefcase },
  { name: "Messages",   href: "/teamlead/messages",  icon: MessageSquare },
  { name: "History",    href: "/teamlead/history",   icon: History },
  { name: "Reports",    href: "/teamlead/reports",   icon: BarChart3 },
  { name: "Settings",   href: "/teamlead/settings",  icon: Settings },
  { name: "Profile",    href: "/teamlead/profile",   icon: User },
];

const NOTIF_ICON: Record<string, string> = {
  task_assigned:"🎯", task_updated:"✏️", task_completed:"✅",
  leave_approved:"✅", leave_rejected:"❌", leave_request:"📅",
  ticket_reply:"🎫", message:"💬",
};

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [notifs,      setNotifs]      = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, token, isAdmin, isTeamLead, logout } = useAuth();

  const nav  = isAdmin ? ADMIN_NAV : isTeamLead ? TEAMLEAD_NAV : EMP_NAV;
  const base = isAdmin ? "/admin" : isTeamLead ? "/teamlead" : "/employee";
  const initials = user?.fullName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0,2) || "U";
  const handleLogout = async () => { await logout(); navigate("/login"); };

  const fetchCount = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/notifications/unread-count`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { const d = await res.json(); setUnreadCount(d.count); }
    } catch {}
  }, [token]);

  const fetchNotifs = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/notifications`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setNotifs(await res.json());
    } catch {}
  }, [token]);

  useEffect(() => { fetchCount(); const id = setInterval(fetchCount, 20000); return () => clearInterval(id); }, [fetchCount]);

  const openNotifPanel = async () => { setNotifOpen(true); await fetchNotifs(); };
  const markOneRead = async (notif: Notification) => {
    if (!notif.read) {
      try {
        await fetch(`${API_URL}/notifications/${notif._id}/read`, { method:"PUT", headers:{ Authorization:`Bearer ${token}` } });
        setNotifs(p => p.map(n => n._id === notif._id ? { ...n, read:true } : n));
        setUnreadCount(c => Math.max(0, c-1));
      } catch {}
    }
    if (notif.link) { navigate(notif.link); setNotifOpen(false); }
  };
  const markAllRead = async () => {
    try {
      await fetch(`${API_URL}/notifications/mark-all-read`, { method:"PUT", headers:{ Authorization:`Bearer ${token}` } });
      setNotifs(p => p.map(n => ({ ...n, read:true }))); setUnreadCount(0);
    } catch {}
  };

  const isActive = (href: string) => {
    if (href === "/admin" || href === "/employee" || href === "/teamlead") return location.pathname === href;
    return location.pathname.startsWith(href);
  };
  const currentPage = nav.find(n => isActive(n.href))?.name || "Dashboard";
  const timeAgo = (iso: string) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now"; if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`; return `${Math.floor(s/86400)}d ago`;
  };

  const portalLabel = isAdmin ? "Admin Portal" : isTeamLead ? "Team Lead Portal" : "Employee Portal";
  const portalCls   = isAdmin ? "bg-violet-50 text-violet-700" : isTeamLead ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700";
  const dotCls      = isAdmin ? "bg-violet-500" : isTeamLead ? "bg-emerald-500" : "bg-blue-500";

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className={`${sidebarOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transition-transform duration-300 lg:translate-x-0 lg:static lg:inset-0 flex flex-col`}>
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm shrink-0">
              <span className="text-white font-bold text-base">N</span>
            </div>
            <div><p className="font-bold text-slate-900 text-sm leading-tight">Nukkad</p><p className="text-slate-400 text-xs">WorkSphere</p></div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 p-1"><X className="size-4" /></button>
        </div>
        <div className="px-4 py-2 border-b border-slate-100 shrink-0">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${portalCls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />{portalLabel}
          </span>
        </div>
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {nav.map(item => {
            const active = isActive(item.href);
            return (
              <Link key={item.href} to={item.href} onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? "bg-blue-50 text-blue-700 shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                <item.icon className={`size-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
                <span className="flex-1">{item.name}</span>
                {active && <ChevronRight className="size-3 text-blue-400" />}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-100 shrink-0">
          <button onClick={() => navigate(`${base}/profile`)}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 hover:bg-blue-50 hover:border-blue-100 transition-colors text-left">
            <Avatar className="size-8 shrink-0"><AvatarFallback className="bg-blue-600 text-white text-xs font-bold">{initials}</AvatarFallback></Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.fullName}</p>
              <p className="text-xs text-slate-400 truncate">@{user?.username}</p>
            </div>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500"><Menu className="size-5" /></button>
            <h2 className="text-base font-bold text-slate-900">{currentPage}</h2>
          </div>
          <div className="flex items-center gap-1">
            <div className="relative">
              <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-slate-700"
                onClick={notifOpen ? () => setNotifOpen(false) : openNotifPanel}>
                <Bell className="size-4" />
                {unreadCount > 0 && (<span className="absolute top-1.5 right-1.5 flex size-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" /></span>)}
              </Button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-slate-900">Notifications</p>
                      {unreadCount > 0 && <Badge className="bg-red-100 text-red-600 text-xs h-4 px-1.5">{unreadCount} new</Badge>}
                    </div>
                    {unreadCount > 0 && <button onClick={markAllRead} className="text-xs text-blue-600 hover:underline font-medium">Mark all read</button>}
                  </div>
                  <ScrollArea className="max-h-96">
                    {notifs.length === 0 ? (
                      <div className="py-10 text-center"><Bell className="size-8 mx-auto mb-2 text-slate-300" /><p className="text-sm text-slate-400">No notifications yet</p></div>
                    ) : (
                      notifs.map(n => (
                        <button key={n._id} onClick={() => markOneRead(n)}
                          className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left border-b border-slate-50 ${!n.read ? "bg-blue-50/60" : ""}`}>
                          <span className="text-lg shrink-0 mt-0.5">{NOTIF_ICON[n.type] || "🔔"}</span>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm leading-snug ${!n.read ? "font-semibold text-slate-900" : "text-slate-700"}`}>{n.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">{n.body}</p>
                            <p className="text-xs text-slate-400 mt-1">{timeAgo(n.createdAt)}</p>
                          </div>
                          {!n.read && <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5" />}
                        </button>
                      ))
                    )}
                  </ScrollArea>
                </div>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 h-9 px-2.5 rounded-xl hover:bg-slate-100">
                  <Avatar className="size-7"><AvatarFallback className="bg-blue-600 text-white text-xs font-bold">{initials}</AvatarFallback></Avatar>
                  <span className="text-sm font-medium text-slate-700 hidden sm:block">{user?.fullName?.split(" ")[0]}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl shadow-xl border-slate-100 bg-white">
                <DropdownMenuLabel className="font-normal px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="size-9"><AvatarFallback className="bg-blue-600 text-white text-sm font-bold">{initials}</AvatarFallback></Avatar>
                    <div><p className="text-sm font-bold text-slate-900">{user?.fullName}</p><p className="text-xs text-slate-400">@{user?.username}</p></div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to={`${base}/profile`} className="flex items-center gap-2.5 cursor-pointer"><User className="size-4 text-slate-400" /> My Profile</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to={`${base}/settings`} className="flex items-center gap-2.5 cursor-pointer"><Settings className="size-4 text-slate-400" /> Settings</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to={`${base}/change-password`} className="flex items-center gap-2.5 cursor-pointer"><KeyRound className="size-4 text-slate-400" /> Change Password</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-2.5 text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer font-semibold"><LogOut className="size-4" /> Sign Out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50" onClick={() => notifOpen && setNotifOpen(false)}><Outlet /></main>
      </div>
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}
