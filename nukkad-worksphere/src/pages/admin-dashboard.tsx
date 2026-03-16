import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users, UsersRound, Zap, CheckSquare, Calendar,
  AlertTriangle, Loader2, UserPlus, TrendingUp, ArrowRight, RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Stats {
  totalEmployees: number; activeEmployees: number; inactiveEmployees: number;
  totalTeams: number; totalSprints: number; activeSprints: number;
  totalTasks: number; overdueTasks: number;
  pendingLeaves: number; approvedLeaves: number;
  openTickets: number; totalLogs: number;
}

const EMPTY_STATS: Stats = {
  totalEmployees:0, activeEmployees:0, inactiveEmployees:0,
  totalTeams:0, totalSprints:0, activeSprints:0,
  totalTasks:0, overdueTasks:0,
  pendingLeaves:0, approvedLeaves:0,
  openTickets:0, totalLogs:0,
};

const COLORS = ["#3b82f6","#10b981","#f59e0b","#ef4444","#8b5cf6","#06b6d4"];

export function AdminDashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [stats,     setStats]     = useState<Stats>(EMPTY_STATS);
  const [employees, setEmployees] = useState<any[]>([]);
  const [tasks,     setTasks]     = useState<any[]>([]);
  const [leaves,    setLeaves]    = useState<any[]>([]);
  const [workStats, setWorkStats] = useState<any[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState("");

  const load = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [s, emps, tsk, lvs, ws] = await Promise.all([
        apiFetch<Stats>("/admin/stats",               token).catch(() => EMPTY_STATS),
        apiFetch<any[]>("/admin/employees",           token).catch(() => []),
        apiFetch<any[]>("/tasks",                     token).catch(() => []),
        apiFetch<any[]>("/leaves",                    token).catch(() => []),
        apiFetch<any[]>("/admin/employee-work-stats", token).catch(() => []),
      ]);
      setStats(s);
      setEmployees(emps);
      setTasks(tsk);
      setLeaves(lvs);
      setWorkStats(ws);
    } catch (e: any) {
      setError(e.message || "Failed to load dashboard");
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [token]);

  const ini = (n: string) => (n||"?").split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <Loader2 className="size-8 animate-spin text-blue-600" />
      <p className="text-slate-400 text-sm">Loading dashboard…</p>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <AlertTriangle className="size-10 text-red-400" />
      <div className="text-center">
        <p className="text-red-600 font-semibold">Failed to load dashboard</p>
        <p className="text-slate-400 text-sm mt-1">{error}</p>
        <p className="text-slate-400 text-xs mt-1">Make sure the backend is running on port 5000</p>
      </div>
      <Button onClick={load} className="bg-blue-600 hover:bg-blue-700">
        <RefreshCw className="size-4 mr-2" />Retry
      </Button>
    </div>
  );

  const s = stats;

  const taskStatusData = [
    { name: "To Do",       value: tasks.filter(t=>t.status==="To Do").length,       fill: "#94a3b8" },
    { name: "In Progress", value: tasks.filter(t=>t.status==="In Progress").length, fill: "#3b82f6" },
    { name: "Completed",   value: tasks.filter(t=>t.status==="Completed").length,   fill: "#10b981" },
  ].filter(d => d.value > 0);

  const taskPriorityData = [
    { name: "High",   value: tasks.filter(t=>t.priority==="High").length,   fill: "#ef4444" },
    { name: "Medium", value: tasks.filter(t=>t.priority==="Medium").length, fill: "#f59e0b" },
    { name: "Low",    value: tasks.filter(t=>t.priority==="Low").length,    fill: "#10b981" },
  ].filter(d => d.value > 0);

  const leaveStatusData = [
    { name: "Pending",  Pending:  s.pendingLeaves  },
    { name: "Approved", Approved: s.approvedLeaves },
    { name: "Rejected", Rejected: leaves.filter(l=>l.status==="Rejected").length },
  ];

  const deptMap: Record<string,number> = {};
  employees.forEach(e => { const d = e.department||"General"; deptMap[d] = (deptMap[d]||0)+1; });
  const deptData = Object.entries(deptMap).map(([name,value],i) => ({ name, value, fill: COLORS[i%COLORS.length] }));

  const kpis = [
    { label:"Total Employees", value:s.totalEmployees, sub:`${s.activeEmployees} active`,  icon:Users,        bg:"bg-blue-50",   ic:"text-blue-600",   path:"/admin/employees" },
    { label:"Total Teams",     value:s.totalTeams,     sub:"across departments",            icon:UsersRound,   bg:"bg-violet-50", ic:"text-violet-600", path:"/admin/teams"     },
    { label:"Active Sprints",  value:s.activeSprints,  sub:`${s.totalSprints} total`,       icon:Zap,          bg:"bg-amber-50",  ic:"text-amber-600",  path:"/admin/sprints"   },
    { label:"Total Tasks",     value:s.totalTasks,     sub:`${s.overdueTasks} overdue`,     icon:CheckSquare,  bg:"bg-teal-50",   ic:"text-teal-600",   path:"/admin/tasks"     },
    { label:"On Leave",        value:s.pendingLeaves,  sub:`${s.approvedLeaves} approved`,  icon:Calendar,     bg:"bg-orange-50", ic:"text-orange-600", path:"/admin/leave"     },
    { label:"Overdue Tasks",   value:s.overdueTasks,   sub:"past deadline",                 icon:AlertTriangle,bg:"bg-red-50",    ic:"text-red-600",    path:"/admin/tasks"     },
  ];

  const pendingLeaves = leaves.filter(l=>l.status==="Pending").slice(0,4);
  const recentTasks   = tasks.slice(0,5);
  const STA: Record<string,string> = {
    "To Do":"bg-slate-100 text-slate-600",
    "In Progress":"bg-blue-100 text-blue-700",
    "Completed":"bg-green-100 text-green-700",
  };

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.fullName}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} className="text-slate-500">
            <RefreshCw className="size-3.5 mr-1.5" />Refresh
          </Button>
          <Button onClick={() => navigate("/admin/employees")} className="bg-blue-600 hover:bg-blue-700 shadow-sm">
            <UserPlus className="size-4 mr-2" />Add Employee
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(k => (
          <Card key={k.label}
            className="border-slate-200 bg-white hover:shadow-md transition-all cursor-pointer group"
            onClick={() => navigate(k.path)}>
            <CardContent className="p-4">
              <div className={`w-10 h-10 rounded-xl ${k.bg} flex items-center justify-center mb-3`}>
                <k.icon className={`size-5 ${k.ic}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{k.value}</p>
              <p className="text-xs font-semibold text-slate-700 mt-0.5 leading-tight">{k.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{k.sub}</p>
              <div className="mt-2 flex items-center gap-1 text-xs text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View</span><ArrowRight className="size-3"/>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(s.overdueTasks > 0 || s.pendingLeaves > 0) && (
        <div className="flex flex-wrap gap-3">
          {s.overdueTasks > 0 && (
            <button onClick={() => navigate("/admin/tasks")}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium hover:bg-red-100 transition-colors">
              <AlertTriangle className="size-4" />
              {s.overdueTasks} overdue task{s.overdueTasks!==1?"s":""} — review now
            </button>
          )}
          {s.pendingLeaves > 0 && (
            <button onClick={() => navigate("/admin/leave")}
              className="flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-200 rounded-xl text-orange-700 text-sm font-medium hover:bg-orange-100 transition-colors">
              <Calendar className="size-4" />
              {s.pendingLeaves} leave request{s.pendingLeaves!==1?"s":""} pending approval
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500"/>Task Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {taskStatusData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-slate-300 text-sm">No tasks yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={taskStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                    dataKey="value" paddingAngle={3}>
                    {taskStatusData.map((d,i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v:any) => [`${v} tasks`]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:"11px"}} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-2 text-center">
              <p className="text-2xl font-bold text-slate-900">{s.totalTasks}</p>
              <p className="text-xs text-slate-400">total tasks</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500"/>Task Priority
            </CardTitle>
          </CardHeader>
          <CardContent>
            {taskPriorityData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-slate-300 text-sm">No tasks yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={taskPriorityData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                    dataKey="value" paddingAngle={3}>
                    {taskPriorityData.map((d,i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v:any) => [`${v} tasks`]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:"11px"}} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-2 text-center">
              <p className="text-2xl font-bold text-red-600">{tasks.filter(t=>t.priority==="High").length}</p>
              <p className="text-xs text-slate-400">high priority</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-violet-500"/>By Department
            </CardTitle>
          </CardHeader>
          <CardContent>
            {deptData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-slate-300 text-sm">No employees yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={deptData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                    dataKey="value" paddingAngle={3}>
                    {deptData.map((d,i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v:any) => [`${v} employees`]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:"11px"}} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-2 text-center">
              <p className="text-2xl font-bold text-violet-600">{s.totalEmployees}</p>
              <p className="text-xs text-slate-400">total employees</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leave Bar Chart */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <TrendingUp className="size-4 text-orange-500"/>Leave Overview
            </CardTitle>
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => navigate("/admin/leave")}>
              Manage Leave
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={leaveStatusData} barSize={32}>
              <XAxis dataKey="name" tick={{fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:11}} axisLine={false} tickLine={false} allowDecimals={false}/>
              <Tooltip />
              <Bar dataKey="Pending"  fill="#f59e0b" radius={[6,6,0,0]}/>
              <Bar dataKey="Approved" fill="#10b981" radius={[6,6,0,0]}/>
              <Bar dataKey="Rejected" fill="#ef4444" radius={[6,6,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Users className="size-4 text-blue-600"/>Employees ({s.totalEmployees})
              </CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => navigate("/admin/employees")}>
                Manage
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {employees.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="size-10 mx-auto mb-2 text-slate-200" />
                <p className="text-slate-400 text-sm">No employees yet</p>
                <Button className="mt-3 bg-blue-600 hover:bg-blue-700 h-8 text-sm"
                  onClick={() => navigate("/admin/employees")}>
                  <UserPlus className="size-4 mr-2"/>Add First Employee
                </Button>
              </div>
            ) : employees.slice(0,6).map((emp:any) => (
              <div key={emp._id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-600 text-white text-xs font-bold">
                      {ini(emp.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{emp.fullName}</p>
                    <p className="text-xs text-slate-400">{emp.jobTitle || emp.department || `@${emp.username}`}</p>
                  </div>
                </div>
                <Badge className={emp.status==="ACTIVE"
                  ? "bg-green-50 text-green-700 border border-green-200 text-xs"
                  : "bg-slate-100 text-slate-500 border border-slate-200 text-xs"}>
                  {emp.status==="ACTIVE"?"Active":"Inactive"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <CheckSquare className="size-4 text-teal-600"/>Recent Tasks
              </CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => navigate("/admin/tasks")}>
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentTasks.length === 0 ? (
              <div className="py-8 text-center">
                <CheckSquare className="size-10 mx-auto mb-2 text-slate-200"/>
                <p className="text-slate-400 text-sm">No tasks yet</p>
              </div>
            ) : recentTasks.map((t:any) => (
              <div key={t._id} className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{t.title}</p>
                  <p className="text-xs text-slate-400">
                    {t.assignedTo?.fullName || "Unassigned"}
                    {t.deadline && ` · Due ${new Date(t.deadline).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`}
                  </p>
                </div>
                <Badge className={`text-xs shrink-0 ${STA[t.status]||"bg-slate-100 text-slate-600"}`}>
                  {t.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {workStats.length > 0 && (
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <TrendingUp className="size-4 text-blue-600"/>Employee Work Allocation
              </CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => navigate("/admin/tasks")}>
                View Tasks
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    {["Employee","Tasks","Completed","In Progress","Allocated","Logged","Progress"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-400 px-4 py-2.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {workStats.slice(0,8).map((w:any) => {
                    const pct  = w.completionPct || 0;
                    return (
                      <tr key={w._id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
                              <span className="text-white text-xs font-bold">{ini(w.fullName)}</span>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{w.fullName}</p>
                              <p className="text-xs text-slate-400">{w.department || w.jobTitle || "—"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700 font-medium">{w.totalTasks}</td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-semibold text-emerald-600">{w.completedTasks}</span>
                          {w.overdueTasks > 0 && <span className="ml-2 text-xs text-red-500 font-semibold">{w.overdueTasks} overdue</span>}
                        </td>
                        <td className="px-4 py-3 text-sm text-blue-600 font-medium">{w.inProgressTasks}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{w.allocatedHours}h</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{w.loggedHours}h</td>
                        <td className="px-4 py-3 min-w-[120px]">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-400">{pct}%</div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${pct>=80?"bg-emerald-500":pct>=50?"bg-blue-500":"bg-amber-400"}`}
                                style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

 
      {pendingLeaves.length > 0 && (
        <Card className="border-orange-100 bg-orange-50/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Calendar className="size-4 text-orange-500"/>Pending Leave Requests ({s.pendingLeaves})
              </CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs border-orange-200 text-orange-700 hover:bg-orange-100"
                onClick={() => navigate("/admin/leave")}>
                Review All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pendingLeaves.map((l:any) => (
                <div key={l._id}
                  className="flex items-center justify-between p-3 bg-white border border-orange-100 rounded-xl shadow-sm">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-orange-500 text-white text-xs font-bold">
                        {ini(l.employee?.fullName||"?")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{l.employee?.fullName}</p>
                      <p className="text-xs text-slate-500">{l.leaveType} · {l.days} day{l.days!==1?"s":""}</p>
                    </div>
                  </div>
                  <Button size="sm" className="bg-orange-600 hover:bg-orange-700 h-7 text-xs shadow-sm"
                    onClick={() => navigate("/admin/leave")}>
                    Review
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}