import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }  from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users, CheckSquare, Clock, AlertTriangle, TrendingUp,
  Loader2, ArrowRight, Circle, BarChart3,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface MemberStat {
  _id: string; fullName: string; username: string;
  department?: string; jobTitle?: string;
  status: string; isOnline: boolean;
  totalTasks: number; completedTasks: number; inProgressTasks: number;
  overdueTasks: number; allocatedHours: number; loggedHours: number;
  completionPct: number;
}
interface TeamLeadData {
  team: { _id: string; name: string; color: string };
  members: MemberStat[];
}

export function TeamLeadDashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [data,    setData]    = useState<TeamLeadData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    (async () => {
      setLoading(true);
      try {
        const d = await apiFetch<TeamLeadData>("/team-lead/dashboard", token);
        setData(d);
      } catch {}
      setLoading(false);
    })();
  }, [token]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="size-8 animate-spin text-blue-600"/>
    </div>
  );

  if (!data) return (
    <div className="text-center py-20 text-slate-500">
      <Users className="size-12 mx-auto mb-3 text-slate-300"/>
      <p className="font-semibold text-slate-700">No team assigned yet</p>
      <p className="text-sm mt-1">Please contact your admin to assign your team.</p>
    </div>
  );

  const { team, members } = data;
  const totalTasks     = members.reduce((s, m) => s + m.totalTasks,     0);
  const completedTasks = members.reduce((s, m) => s + m.completedTasks, 0);
  const overdueTasks   = members.reduce((s, m) => s + m.overdueTasks,   0);
  const totalLogged    = members.reduce((s, m) => s + m.loggedHours,    0);
  const onlineCount    = members.filter(m => m.isOnline).length;
  const teamPct        = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.fullName?.split(" ")[0]}'s Dashboard
          </h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <span
              className="inline-block size-3 rounded-full"
              style={{ backgroundColor: team.color }}
            />
            {team.name} · {members.length} member{members.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          variant="outline"
          className="text-sm"
          onClick={() => navigate("/teamlead/tasks")}
        >
          View All Tasks <ArrowRight className="size-4 ml-1"/>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Team Members",   value: members.length, icon: Users,        color: "bg-blue-50 text-blue-600",    sub: `${onlineCount} online` },
          { label: "Total Tasks",    value: totalTasks,     icon: CheckSquare,  color: "bg-violet-50 text-violet-600", sub: `${completedTasks} done` },
          { label: "Overdue Tasks",  value: overdueTasks,   icon: AlertTriangle,color: "bg-red-50 text-red-600",      sub: "need attention" },
          { label: "Logged Hours",   value: `${totalLogged}h`, icon: Clock,     color: "bg-emerald-50 text-emerald-600", sub: "this period" },
        ].map(c => (
          <Card key={c.label} className="border-slate-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-slate-500">{c.label}</p>
                <div className={`size-8 rounded-lg flex items-center justify-center ${c.color}`}>
                  <c.icon className="size-4"/>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{c.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Team Progress */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="size-5 text-blue-600"/> Team Progress
            </CardTitle>
            <Badge className="bg-blue-50 text-blue-700 border-blue-200 font-semibold">
              {teamPct}% overall
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mb-6">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${teamPct}%` }}
            />
          </div>

          {/* Member rows */}
          <div className="space-y-4">
            {members.map(m => (
              <div key={m._id} className="border border-slate-100 rounded-xl p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between mb-3 gap-2">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="size-9 rounded-full bg-slate-100 flex items-center justify-center font-semibold text-slate-700 text-sm">
                        {m.fullName.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}
                      </div>
                      <Circle
                        className={`absolute -bottom-0.5 -right-0.5 size-3 ${m.isOnline ? "text-emerald-500" : "text-slate-300"}`}
                        fill="currentColor"
                      />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{m.fullName}</p>
                      <p className="text-xs text-slate-400">{m.jobTitle || m.department || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    <Badge className={`text-xs ${m.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {m.status}
                    </Badge>
                    {m.overdueTasks > 0 && (
                      <Badge className="text-xs bg-red-100 text-red-700">
                        {m.overdueTasks} overdue
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-4 gap-3 text-center mb-3">
                  {[
                    { label: "Total",     value: m.totalTasks },
                    { label: "Done",      value: m.completedTasks },
                    { label: "Active",    value: m.inProgressTasks },
                    { label: "Hrs Logged",value: `${m.loggedHours}h` },
                  ].map(s => (
                    <div key={s.label} className="bg-slate-50 rounded-lg p-2">
                      <p className="text-lg font-bold text-slate-800">{s.value}</p>
                      <p className="text-xs text-slate-400">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="size-3"/> Task Completion
                    </span>
                    <span className="font-semibold">{m.completionPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        m.completionPct >= 80 ? "bg-emerald-500" :
                        m.completionPct >= 50 ? "bg-blue-500" :
                        m.completionPct >= 25 ? "bg-amber-500" : "bg-red-400"
                      }`}
                      style={{ width: `${m.completionPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
