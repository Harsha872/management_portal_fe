import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }  from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckSquare, Clock, Calendar, Loader2, AlertTriangle,
  Flag, ArrowRight, Zap, TrendingUp,
  BarChart3, MessageSquare, Sun, Moon, Sparkles,
  X, ChevronRight, Timer, Target,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

export function EmployeeDashboard() {
  const { user, token, isFirstLoginToday, clearFirstLoginFlag } = useAuth();
  const navigate = useNavigate();

  const [tasks,        setTasks]        = useState<any[]>([]);
  const [logs,         setLogs]         = useState<any[]>([]);
  const [leaves,       setLeaves]       = useState<any[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [showGreeting, setShowGreeting] = useState(false);

  const now  = new Date();
  const hour = now.getHours();

  useEffect(() => {
    if (!token) return;
    (async () => {
      setLoading(true);
      try {
        const [t, l, lv] = await Promise.all([
          apiFetch<any[]>("/tasks",     token),
          apiFetch<any[]>("/work-logs", token),
          apiFetch<any[]>("/leaves",    token),
        ]);
        setTasks(t); setLogs(l); setLeaves(lv);
      } catch {}
      setLoading(false);
    })();
  }, [token]);

  useEffect(() => {
    if (isFirstLoginToday) setShowGreeting(true);
  }, [isFirstLoginToday]);

  const dismissGreeting = () => {
    setShowGreeting(false);
    clearFirstLoginFlag();
  };

  // ── Computed stats ──────────────────────────────────────────────────────────
  const totalHours    = logs.reduce((s, l) => s + (l.hours || 0), 0);
  const usedLeaveDays = leaves.filter(l => l.status === "Approved").reduce((s, l) => s + l.days, 0);
  const myOverdue     = tasks.filter(t => t.status !== "Completed" && t.deadline && new Date(t.deadline) < now);
  const completed     = tasks.filter(t => t.status === "Completed");
  const inProgress    = tasks.filter(t => t.status === "In Progress");
  const toDo          = tasks.filter(t => t.status === "To Do");
  const taskPct       = tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0;

  // Work allocation
  const totalAllocated = tasks.reduce((s, t) => s + (t.allocatedHours || 0), 0);
  const totalLogged    = tasks.reduce((s, t) => s + (t.loggedHours   || 0), 0);
  const workPct        = totalAllocated > 0 ? Math.min(100, Math.round((totalLogged / totalAllocated) * 100)) : 0;

  // Today's logged hours
  const today = new Date(); today.setHours(0,0,0,0);
  const todayHours = logs
    .filter(l => new Date(l.date || l.createdAt) >= today)
    .reduce((s, l) => s + (l.hours || 0), 0);

  // ── Greeting helpers ────────────────────────────────────────────────────────
  const greetLabel = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const GreetIcon  = hour < 12 ? Sun : hour < 17 ? Zap : Moon;
  const dateStr    = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const greetMessage = () => {
    if (myOverdue.length > 0)
      return `You have ${myOverdue.length} overdue task${myOverdue.length !== 1 ? "s" : ""} needing attention.`;
    if (inProgress.length > 0)
      return `${inProgress.length} task${inProgress.length !== 1 ? "s" : ""} in progress. Keep the momentum going!`;
    if (toDo.length > 0)
      return `${toDo.length} task${toDo.length !== 1 ? "s" : ""} waiting. Ready to get started?`;
    return "All caught up! Great work today.";
  };

  const PRI: Record<string, string> = {
    High:   "bg-red-100 text-red-700",
    Medium: "bg-amber-100 text-amber-700",
    Low:    "bg-blue-100 text-blue-700",
  };
  const STA: Record<string, string> = {
    "To Do":       "bg-slate-100 text-slate-600",
    "In Progress": "bg-blue-100 text-blue-700",
    "Completed":   "bg-emerald-100 text-emerald-700",
  };

  return (
    <div className="space-y-5">

      {/* ── DAILY LOGIN GREETING MODAL ─────────────────────────────────── */}
      {showGreeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={dismissGreeting}>
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
            style={{ animation: "slideUp 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>

            <div className="relative bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-500 px-6 pt-8 pb-10">
              <div className="absolute inset-0 opacity-10"
                style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "20px 20px" }} />

              <button onClick={dismissGreeting}
                className="absolute top-4 right-4 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors">
                <X className="size-3.5 text-white" />
              </button>

              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <GreetIcon className="size-5 text-white" />
                  </div>
                  <span className="text-blue-100 text-sm font-medium">{greetLabel}</span>
                </div>
                <h2 className="text-2xl font-bold text-white leading-tight">
                  {user?.fullName?.split(" ")[0]}, welcome back! 👋
                </h2>
                <p className="text-blue-100 text-sm mt-1">{dateStr}</p>
              </div>
            </div>

            <div className="relative -mt-5 mx-5">
              <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-4 grid grid-cols-3 gap-3 text-center">
                {[
                  { label: "Tasks",      value: tasks.length,     sub: `${toDo.length} to do`,         color: "text-blue-600"    },
                  { label: "Done",       value: completed.length, sub: `${taskPct}% complete`,          color: "text-emerald-600" },
                  { label: "Hrs Today",  value: `${todayHours}h`, sub: `${totalHours}h total`,          color: "text-violet-600"  },
                ].map(s => (
                  <div key={s.label}>
                    <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-xs font-semibold text-slate-700">{s.label}</p>
                    <p className="text-xs text-slate-400">{s.sub}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 pt-4 pb-5 space-y-4">
              <div className={`flex items-start gap-3 p-3 rounded-xl text-sm ${
                myOverdue.length > 0 ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
              }`}>
                {myOverdue.length > 0 ? <AlertTriangle className="size-4 shrink-0 mt-0.5" /> : <Sparkles className="size-4 shrink-0 mt-0.5" />}
                <p className="font-medium">{greetMessage()}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "My Tasks",   path: "/employee/tasks",     icon: CheckSquare },
                  { label: "Log Hours",  path: "/employee/work-logs", icon: Clock       },
                  { label: "Apply Leave",path: "/employee/leave",     icon: Calendar    },
                  { label: "Messages",   path: "/employee/messages",  icon: MessageSquare},
                ].map(a => (
                  <button key={a.label}
                    onClick={() => { dismissGreeting(); navigate(a.path); }}
                    className="flex items-center gap-2 p-3 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 rounded-xl border border-slate-200 transition-all text-sm font-medium text-slate-700">
                    <a.icon className="size-4 text-slate-400" />
                    {a.label}
                    <ChevronRight className="size-3.5 ml-auto text-slate-300" />
                  </button>
                ))}
              </div>

              <Button className="w-full bg-blue-600 hover:bg-blue-700 shadow-sm" onClick={dismissGreeting}>
                Start Working
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── PAGE HEADER ───────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {dateStr}
            {user?.department && <span className="text-slate-300"> · {user.department}</span>}
          </p>
        </div>
      </div>

      {/* ── OVERDUE ALERT ─────────────────────────────────────────────── */}
      {!loading && myOverdue.length > 0 && (
        <button className="w-full text-left" onClick={() => navigate("/employee/tasks")}>
          <Card className="border-red-200 bg-red-50 hover:bg-red-100 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="size-4 text-red-600" />
                </div>
                <div>
                  <p className="font-semibold text-red-800 text-sm">
                    {myOverdue.length} overdue task{myOverdue.length !== 1 ? "s" : ""}
                  </p>
                  <p className="text-xs text-red-500">Past deadline — review and update now</p>
                </div>
              </div>
              <ArrowRight className="size-4 text-red-400" />
            </CardContent>
          </Card>
        </button>
      )}

      {/* ── KPI CARDS ─────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="size-6 animate-spin text-blue-500" /></div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "My Tasks",     value: tasks.length,                        sub: `${inProgress.length} in progress`,  icon: CheckSquare, bg: "bg-blue-50",    ic: "text-blue-600",   path: "/employee/tasks"     },
            { label: "Hours Logged", value: `${totalHours}h`,                    sub: `${todayHours}h today`,              icon: Clock,       bg: "bg-violet-50",  ic: "text-violet-600", path: "/employee/work-logs" },
            { label: "Leave Left",   value: `${Math.max(0, 20-usedLeaveDays)}d`, sub: `${usedLeaveDays}d used this year`,  icon: Calendar,    bg: "bg-orange-50",  ic: "text-orange-600", path: "/employee/leave"     },
            { label: "Completion",   value: `${taskPct}%`,                       sub: `${completed.length}/${tasks.length} done`, icon: Target, bg: "bg-emerald-50",ic: "text-emerald-600",path: "/employee/tasks"     },
          ].map(k => (
            <Card key={k.label}
              className="border-slate-200 bg-white hover:shadow-md transition-all cursor-pointer"
              onClick={() => navigate(k.path)}>
              <CardContent className="p-4">
                <div className={`w-10 h-10 rounded-xl ${k.bg} flex items-center justify-center mb-3`}>
                  <k.icon className={`size-5 ${k.ic}`} />
                </div>
                <p className="text-2xl font-bold text-slate-900">{k.value}</p>
                <p className="text-sm font-semibold text-slate-700 mt-0.5">{k.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{k.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── PROGRESS + WORK ALLOCATION ────────────────────────────────── */}
      {!loading && tasks.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Task completion */}
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="size-4 text-blue-600" />
                  <p className="text-sm font-bold text-slate-800">Task Completion</p>
                </div>
                <span className="text-xl font-bold text-blue-600">{taskPct}%</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-4">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-700"
                  style={{ width: `${taskPct}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "To Do",       count: toDo.length,       color: "text-slate-600",   bg: "bg-slate-50",   dot: "bg-slate-400"   },
                  { label: "In Progress", count: inProgress.length, color: "text-blue-600",    bg: "bg-blue-50",    dot: "bg-blue-500"    },
                  { label: "Completed",   count: completed.length,  color: "text-emerald-600", bg: "bg-emerald-50", dot: "bg-emerald-500" },
                ].map(s => (
                  <div key={s.label} className={`${s.bg} rounded-xl p-2.5 text-center`}>
                    <div className={`w-2 h-2 rounded-full ${s.dot} mx-auto mb-1`} />
                    <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-tight">{s.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Logged Hours / Work Allocation */}
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Timer className="size-4 text-amber-500" />
                  <p className="text-sm font-bold text-slate-800">Logged Hours</p>
                </div>
                <span className={`text-xl font-bold ${workPct >= 100 ? "text-emerald-600" : workPct >= 60 ? "text-blue-600" : "text-amber-600"}`}>
                  {workPct}%
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    workPct >= 100 ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                    : workPct >= 60 ? "bg-gradient-to-r from-blue-500 to-blue-400"
                    : "bg-gradient-to-r from-amber-500 to-amber-400"
                  }`}
                  style={{ width: `${workPct}%` }} />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mb-4">
                <span className="font-medium text-slate-600">{totalLogged}h logged</span>
                <span>{totalAllocated}h allocated</span>
              </div>

              {/* How to log hours hint */}
              <button
                onClick={() => navigate("/employee/work-logs")}
                className="w-full flex items-center gap-3 p-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors text-left">
                <Clock className="size-4 text-amber-600 shrink-0"/>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-amber-800">Log your hours</p>
                  <p className="text-xs text-amber-600">Record the time you've worked on tasks today</p>
                </div>
                <ArrowRight className="size-3.5 text-amber-500 shrink-0"/>
              </button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── PER-TASK PROGRESS ─────────────────────────────────────────── */}
      {!loading && inProgress.length > 0 && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp className="size-4 text-blue-600" />
                In Progress — Task Progress
              </CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => navigate("/employee/tasks")}>
                View All <ArrowRight className="size-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {inProgress.slice(0, 5).map(t => {
              const alloc  = t.allocatedHours || 0;
              const logged = t.loggedHours    || 0;
              const wPct   = alloc > 0 ? Math.min(100, Math.round((logged / alloc) * 100)) : 0;
              const overdue = t.deadline && new Date(t.deadline) < now;
              return (
                <div key={t._id}
                  className={`p-3 rounded-xl border transition-all hover:shadow-sm cursor-pointer ${
                    overdue ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-white hover:border-blue-200"
                  }`}
                  onClick={() => navigate("/employee/tasks")}>
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {t.ticketNumber && (
                        <span className="text-xs font-mono font-bold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded shrink-0">
                          {t.ticketNumber}
                        </span>
                      )}
                      <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge className={`text-xs ${PRI[t.priority] || ""}`}>{t.priority}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="size-3"/>
                        {logged}h logged {alloc > 0 ? `/ ${alloc}h allocated` : ""}
                      </span>
                      {alloc > 0 && <span className="font-semibold">{wPct}%</span>}
                    </div>
                    {alloc > 0 && (
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${wPct >= 100 ? "bg-emerald-500" : wPct >= 60 ? "bg-blue-500" : "bg-amber-400"}`}
                          style={{ width: `${wPct}%` }}
                        />
                      </div>
                    )}
                    {t.deadline && (
                      <p className={`text-xs ${overdue ? "text-red-500 font-semibold" : "text-slate-400"}`}>
                        {overdue ? "⚠ Overdue · " : "Due "}
                        {new Date(t.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        {t.sprint?.name && ` · ${t.sprint.name}`}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* ── MY TASKS LIST ─────────────────────────────────────────────── */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <CheckSquare className="size-4 text-blue-600" />My Assigned Tasks
            </CardTitle>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => navigate("/employee/tasks")}>
              View All <ArrowRight className="size-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-3">
          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-blue-500" /></div>
          ) : tasks.length === 0 ? (
            <div className="py-10 text-center">
              <CheckSquare className="size-10 mx-auto mb-2 text-slate-200" />
              <p className="text-slate-400 text-sm">No tasks assigned yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {[
                ...tasks.filter(t => t.status !== "Completed" && t.deadline && new Date(t.deadline) < now),
                ...tasks.filter(t => t.status === "In Progress" && !(t.deadline && new Date(t.deadline) < now)),
                ...tasks.filter(t => t.status === "To Do"       && !(t.deadline && new Date(t.deadline) < now)),
                ...tasks.filter(t => t.status === "Completed"),
              ].slice(0, 7).map(t => {
                const overdue = t.status !== "Completed" && t.deadline && new Date(t.deadline) < now;
                const alloc   = t.allocatedHours || 0;
                const logged  = t.loggedHours    || 0;
                const wPct    = alloc > 0 ? Math.min(100, Math.round((logged / alloc) * 100)) : 0;
                return (
                  <div key={t._id}
                    className={`p-3 rounded-xl border transition-all hover:shadow-sm cursor-pointer ${
                      overdue ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-white hover:border-blue-200"
                    }`}
                    onClick={() => navigate("/employee/tasks")}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {t.ticketNumber && (
                            <span className="text-xs font-mono font-bold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded shrink-0">
                              {t.ticketNumber}
                            </span>
                          )}
                          <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                          {overdue && (
                            <span className="text-xs font-bold text-red-600 flex items-center gap-0.5 shrink-0">
                              <AlertTriangle className="size-3" />OVERDUE
                            </span>
                          )}
                        </div>
                        {alloc > 0 && (
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${wPct >= 100 ? "bg-emerald-500" : wPct >= 60 ? "bg-blue-500" : "bg-amber-400"}`}
                                style={{ width: `${wPct}%` }} />
                            </div>
                            <span className="text-xs text-slate-400 shrink-0">{logged}h / {alloc}h</span>
                          </div>
                        )}
                        {t.deadline && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            Due {new Date(t.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            {t.sprint?.name && ` · ${t.sprint.name}`}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge className={`text-xs ${PRI[t.priority] || ""}`}>
                          <Flag className="size-2.5 mr-1" />{t.priority}
                        </Badge>
                        <Badge className={`text-xs ${STA[t.status] || ""}`}>{t.status}</Badge>
                      </div>
                    </div>
                  </div>
                );
              })}
              {tasks.length > 7 && (
                <button className="text-xs text-blue-600 hover:underline w-full text-center pt-1"
                  onClick={() => navigate("/employee/tasks")}>
                  +{tasks.length - 7} more tasks →
                </button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── QUICK ACTIONS ─────────────────────────────────────────────── */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-800">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Log Hours",   sub: "Record work time", icon: Clock,        bg: "bg-violet-50", ic: "text-violet-600", path: "/employee/work-logs" },
              { label: "Apply Leave", sub: "Request time off", icon: Calendar,     bg: "bg-orange-50", ic: "text-orange-600", path: "/employee/leave"     },
              { label: "My Tasks",    sub: "View all tasks",   icon: CheckSquare,  bg: "bg-blue-50",   ic: "text-blue-600",   path: "/employee/tasks"     },
              { label: "Messages",    sub: "Chat with admin",  icon: MessageSquare,bg: "bg-teal-50",   ic: "text-teal-600",   path: "/employee/messages"  },
            ].map(a => (
              <button key={a.label} onClick={() => navigate(a.path)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50/30 transition-all text-center group">
                <div className={`w-10 h-10 rounded-xl ${a.bg} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <a.icon className={`size-5 ${a.ic}`} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">{a.label}</p>
                  <p className="text-xs text-slate-400">{a.sub}</p>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to   { opacity: 1; transform: translateY(0)    scale(1);    }
        }
      `}</style>
    </div>
  );
}
