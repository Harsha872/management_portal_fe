import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }  from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { History, CheckSquare, Zap, Clock, Loader2, ChevronDown, ChevronUp, Flag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface HistEntry { _id:string; changedBy:{fullName:string}; field:string; from:string; to:string; createdAt:string; }
interface Task { _id:string; title:string; priority:string; status:string; history:HistEntry[];
  assignedTo?:{fullName:string}; createdBy:{fullName:string}; createdAt:string; }
interface Sprint { _id:string; name:string; status:string; startDate?:string; endDate?:string;
  createdBy:{fullName:string}; taskCount:number; completedTasks:number; createdAt:string; }
interface WorkLog { _id:string; task:string; logType:string; hours:number; date:string;
  description:string; user:{fullName:string}; comments:any[]; createdAt:string; }

const STA_TASK:Record<string,string> = {
  "To Do":"bg-slate-100 text-slate-700","In Progress":"bg-blue-100 text-blue-700","Completed":"bg-green-100 text-green-700"
};
const STA_SP:Record<string,string> = {
  Planning:"bg-orange-100 text-orange-700",Active:"bg-blue-100 text-blue-700",Completed:"bg-green-100 text-green-700"
};
const PRI:Record<string,string> = {
  High:"bg-red-100 text-red-700",Medium:"bg-orange-100 text-orange-700",Low:"bg-blue-100 text-blue-700"
};

export function HistoryPage() {
  const { token, isAdmin } = useAuth();
  const [tab, setTab]           = useState("tasks");
  const [tasks,   setTasks]     = useState<Task[]>([]);
  const [sprints, setSprints]   = useState<Sprint[]>([]);
  const [logs,    setLogs]       = useState<WorkLog[]>([]);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState<string|null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [t,s,l] = await Promise.all([
          apiFetch<Task[]>("/tasks", token!),
          apiFetch<Sprint[]>("/sprints", token!),
          apiFetch<WorkLog[]>("/work-logs", token!),
        ]);
        setTasks(t); setSprints(s); setLogs(l);
      } catch {}
      setLoading(false);
    };
    load();
  }, [token]);

  const fmt = (d:string) => new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  const fmtTime = (d:string) => new Date(d).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const timeAgo = (iso:string) => {
    const s = Math.floor((Date.now()-new Date(iso).getTime())/1000);
    if (s<60) return "just now";
    if (s<3600) return `${Math.floor(s/60)}m ago`;
    if (s<86400) return `${Math.floor(s/3600)}h ago`;
    if (s<604800) return `${Math.floor(s/86400)}d ago`;
    return fmt(iso);
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <History className="size-6 text-blue-600"/>History
        </h1>
        <p className="text-slate-500 text-sm mt-1">Complete audit trail of tasks, sprints, and work logs</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><CheckSquare className="size-5 text-blue-600"/></div>
            <div><p className="text-2xl font-bold text-slate-900">{tasks.length}</p><p className="text-xs text-slate-500">Total Tasks</p></div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-violet-50 rounded-xl flex items-center justify-center"><Zap className="size-5 text-violet-600"/></div>
            <div><p className="text-2xl font-bold text-slate-900">{sprints.length}</p><p className="text-xs text-slate-500">Total Sprints</p></div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center"><Clock className="size-5 text-green-600"/></div>
            <div><p className="text-2xl font-bold text-slate-900">{logs.length}</p><p className="text-xs text-slate-500">Work Log Entries</p></div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="tasks" className="flex items-center gap-1.5"><CheckSquare className="size-3.5"/>Task History</TabsTrigger>
          <TabsTrigger value="sprints" className="flex items-center gap-1.5"><Zap className="size-3.5"/>Sprint History</TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-1.5"><Clock className="size-3.5"/>Work Log History</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* ── TASK HISTORY ── */}
      {tab==="tasks" && (
        <div className="space-y-2">
          {tasks.length===0 && <p className="text-sm text-slate-400 text-center py-12">No tasks yet.</p>}
          {tasks.map(task => (
            <Card key={task._id} className="border-slate-200 bg-white">
              <CardContent className="p-0">
                <button
                  className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors"
                  onClick={() => setExpanded(expanded===task._id ? null : task._id)}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900 text-sm">{task.title}</span>
                        <Badge className={`text-xs ${PRI[task.priority]||""}`}>{task.priority}</Badge>
                        <Badge className={`text-xs ${STA_TASK[task.status]||""}`}>{task.status}</Badge>
                      </div>
                      <div className="flex gap-3 text-xs text-slate-500">
                        {task.assignedTo && <span>Assigned: {task.assignedTo.fullName}</span>}
                        <span>Created: {fmt(task.createdAt)}</span>
                        <span className="text-blue-600 font-medium">{task.history.length} change{task.history.length!==1?"s":""}</span>
                      </div>
                    </div>
                  </div>
                  {expanded===task._id ? <ChevronUp className="size-4 text-slate-400 shrink-0"/> : <ChevronDown className="size-4 text-slate-400 shrink-0"/>}
                </button>

                {expanded===task._id && (
                  <div className="px-4 pb-4 pt-0 border-t border-slate-100">
                    {task.history.length===0 ? (
                      <p className="text-xs text-slate-400 py-3">No changes recorded.</p>
                    ) : (
                      <div className="relative mt-3">
                        <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-100"/>
                        <div className="space-y-3">
                          {[...task.history].reverse().map((h,i) => (
                            <div key={h._id} className="flex gap-3 relative">
                              <div className={`w-5 h-5 rounded-full border-2 border-white flex items-center justify-center shrink-0 z-10 ${
                                h.to==="Completed"?"bg-green-500":h.to==="In Progress"?"bg-blue-500":"bg-slate-300"
                              }`}>
                                <div className="w-1.5 h-1.5 rounded-full bg-white"/>
                              </div>
                              <div className="flex-1 pb-1">
                                <p className="text-xs text-slate-700">
                                  <span className="font-semibold">{h.changedBy?.fullName||"System"}</span>
                                  {" "}{h.field==="status" ? "changed status" : `updated ${h.field}`}
                                  {h.from && <span className="text-slate-400"> from <span className="font-medium text-slate-600">{h.from}</span></span>}
                                  {" → "}<span className="font-semibold text-blue-600">{h.to}</span>
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">{timeAgo(h.createdAt)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── SPRINT HISTORY ── */}
      {tab==="sprints" && (
        <div className="space-y-2">
          {sprints.length===0 && <p className="text-sm text-slate-400 text-center py-12">No sprints yet.</p>}
          {sprints.map(sprint => (
            <Card key={sprint._id} className="border-slate-200 bg-white">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-slate-900">{sprint.name}</span>
                      <Badge className={`text-xs ${STA_SP[sprint.status]||""}`}>{sprint.status}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-500 mb-3">
                      <span>Created by {sprint.createdBy?.fullName}</span>
                      <span>Created {fmt(sprint.createdAt)}</span>
                      {sprint.startDate && <span>Start: {fmt(sprint.startDate)}</span>}
                      {sprint.endDate   && <span>End: {fmt(sprint.endDate)}</span>}
                    </div>
                    {/* Task progress */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>{sprint.completedTasks}/{sprint.taskCount} tasks completed</span>
                        <span className="font-semibold text-blue-600">
                          {sprint.taskCount>0 ? Math.round((sprint.completedTasks/sprint.taskCount)*100) : 0}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{
                          width:`${sprint.taskCount>0?Math.round((sprint.completedTasks/sprint.taskCount)*100):0}%`
                        }}/>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-center bg-slate-50 rounded-xl p-3">
                    <p className="text-xl font-bold text-slate-900">{sprint.taskCount}</p>
                    <p className="text-xs text-slate-500">Tasks</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── WORK LOG HISTORY ── */}
      {tab==="logs" && (
        <div className="space-y-2">
          {logs.length===0 && <p className="text-sm text-slate-400 text-center py-12">No work logs yet.</p>}
          {logs.map(log => (
            <Card key={log._id} className="border-slate-200 bg-white">
              <CardContent className="p-0">
                <button
                  className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors"
                  onClick={() => setExpanded(expanded===log._id ? null : log._id)}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-slate-900 text-sm">{log.task}</span>
                      <Badge variant="outline" className="text-xs">{log.logType}</Badge>
                      <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">{log.hours}h</span>
                    </div>
                    <div className="flex gap-3 text-xs text-slate-500">
                      {isAdmin && <span>{log.user.fullName}</span>}
                      <span>{fmt(log.date)}</span>
                      {log.comments.length>0 && <span className="text-blue-600">{log.comments.length} comment{log.comments.length!==1?"s":""}</span>}
                    </div>
                  </div>
                  {log.comments.length>0 && (
                    expanded===log._id ? <ChevronUp className="size-4 text-slate-400 shrink-0"/> : <ChevronDown className="size-4 text-slate-400 shrink-0"/>
                  )}
                </button>

                {expanded===log._id && log.comments.length>0 && (
                  <div className="px-4 pb-4 border-t border-slate-100">
                    {log.description && <p className="text-xs text-slate-600 italic mt-3 mb-2">"{log.description}"</p>}
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Comments</p>
                    <div className="space-y-2">
                      {log.comments.map((c:any) => (
                        <div key={c._id} className={`flex gap-2.5 ${c.author?.role==="ADMIN"?"flex-row-reverse":""}`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${c.author?.role==="ADMIN"?"bg-violet-600":"bg-blue-600"}`}>
                            {(c.author?.fullName||"?").charAt(0)}
                          </div>
                          <div className={`rounded-xl px-3 py-2 text-xs max-w-sm ${c.author?.role==="ADMIN"?"bg-violet-50 border border-violet-100":"bg-slate-50 border border-slate-100"}`}>
                            <p className="font-semibold text-slate-800">{c.author?.fullName} <span className="font-normal text-slate-400">{timeAgo(c.createdAt)}</span></p>
                            <p className="text-slate-700 mt-0.5">{c.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
