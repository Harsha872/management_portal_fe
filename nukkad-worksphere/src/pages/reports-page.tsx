import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }  from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Users, CheckSquare, Clock, Ticket, Loader2, Briefcase } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

export function ReportsPage() {
  const { token } = useAuth();
  const [data, setData]     = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [stats, employees, tasks, logs, tickets, leaves] = await Promise.all([
          apiFetch("/admin/stats",     token!),
          apiFetch("/admin/employees", token!),
          apiFetch("/tasks",           token!),
          apiFetch("/work-logs",       token!),
          apiFetch("/tickets",         token!),
          apiFetch("/leaves",          token!),
        ]);
        setData({ stats, employees, tasks, logs, tickets, leaves });
      } catch {}
      setLoading(false);
    };
    load();
  }, [token]);

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;
  if (!data)   return null;

  const { stats, employees, tasks, logs, tickets, leaves } = data;
  const initials = (n: string) => n.split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2);
  const totalHours = logs.reduce((s:number,l:any)=>s+l.hours,0);

  const deptMap: Record<string,number> = {};
  employees.forEach((e:any) => {
    const dept = e.department || "Unassigned";
    deptMap[dept] = (deptMap[dept]||0)+1;
  });
  const depts = Object.entries(deptMap).sort((a,b)=>b[1]-a[1]);

  const tasksByStatus = {
    "To Do":      tasks.filter((t:any)=>t.status==="To Do").length,
    "In Progress":tasks.filter((t:any)=>t.status==="In Progress").length,
    "Completed":  tasks.filter((t:any)=>t.status==="Completed").length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="text-slate-500 text-sm mt-1">Live overview of all workforce data</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label:"Total Employees",   value:stats.totalEmployees,     icon:Users,       bg:"bg-blue-50",   ic:"text-blue-600" },
          { label:"Active Employees",  value:stats.activeEmployees,    icon:Users,       bg:"bg-green-50",  ic:"text-green-600" },
          { label:"Total Tasks",       value:tasks.length,             icon:CheckSquare, bg:"bg-indigo-50", ic:"text-indigo-600" },
          { label:"Hours Logged",      value:`${totalHours}h`,         icon:Clock,       bg:"bg-purple-50", ic:"text-purple-600" },
          { label:"Open Tickets",      value:tickets.filter((t:any)=>t.status==="Open").length, icon:Ticket, bg:"bg-orange-50", ic:"text-orange-600" },
          { label:"Pending Leaves",    value:leaves.filter((l:any)=>l.status==="Pending").length, icon:Briefcase, bg:"bg-yellow-50", ic:"text-yellow-700" },
          { label:"Approved Leaves",   value:leaves.filter((l:any)=>l.status==="Approved").length, icon:Briefcase, bg:"bg-teal-50", ic:"text-teal-600" },
          { label:"Inactive Employees",value:stats.inactiveEmployees,  icon:Users,       bg:"bg-red-50",    ic:"text-red-500" },
        ].map(k => (
          <Card key={k.label} className="border-slate-200 bg-white">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${k.bg} flex items-center justify-center shrink-0`}>
                <k.icon className={`size-5 ${k.ic}`}/>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{k.value}</p>
                <p className="text-xs text-slate-500 leading-tight">{k.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task breakdown */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-4"><CardTitle className="text-base">Task Status Breakdown</CardTitle></CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No tasks yet</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(tasksByStatus).map(([status, count]) => {
                  const pct = tasks.length > 0 ? Math.round((count/tasks.length)*100) : 0;
                  const barColor = status==="Completed"?"bg-green-500":status==="In Progress"?"bg-blue-500":"bg-slate-300";
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium text-slate-700">{status}</span>
                        <span className="text-slate-500">{count} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full transition-all`} style={{width:`${pct}%`}}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Department breakdown */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-4"><CardTitle className="text-base">Department Breakdown</CardTitle></CardHeader>
          <CardContent>
            {depts.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No employees yet</p>
            ) : (
              <div className="space-y-3">
                {depts.map(([dept, count]) => {
                  const pct = Math.round((count/employees.length)*100);
                  return (
                    <div key={dept} className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-slate-700 truncate flex-1">{dept}</span>
                      <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0">
                        <div className="h-full bg-blue-500 rounded-full" style={{width:`${pct}%`}}/>
                      </div>
                      <span className="text-sm font-semibold text-slate-700 w-6 text-right shrink-0">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Employee table */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">All Employees ({employees.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">No employees yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    {["Employee","Department","Job Title","Status","Joined"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 pb-3 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp:any) => (
                    <tr key={emp._id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8"><AvatarFallback className="bg-blue-600 text-white text-xs font-bold">{initials(emp.fullName)}</AvatarFallback></Avatar>
                          <p className="text-sm font-semibold text-slate-900">{emp.fullName}</p>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-sm text-slate-600">{emp.department||"—"}</td>
                      <td className="py-3 pr-4 text-sm text-slate-600">{emp.jobTitle||"—"}</td>
                      <td className="py-3 pr-4">
                        <Badge className={emp.status==="ACTIVE"?"bg-green-100 text-green-700 border border-green-200":"bg-red-100 text-red-700 border border-red-200"}>
                          {emp.status==="ACTIVE"?"● Active":"● Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 text-sm text-slate-500">
                        {emp.joinDate ? new Date(emp.joinDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
