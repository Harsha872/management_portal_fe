import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, Search, Trash2, Edit, Flag, Clock, CheckSquare,
  Loader2, MessageSquare, Send, History, ChevronDown, ChevronUp,
  ListTodo, Check, AlertCircle, Zap, X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

/* ── Types ─────────────────────────────────────────────────────── */
interface Comment   { _id:string; author:{_id:string;fullName:string;role:string}; text:string; createdAt:string; }
interface HistEntry { _id:string; changedBy:{fullName:string}; field:string; from:string; to:string; createdAt:string; }
interface Task {
  _id:string; title:string; description:string;
  priority:"High"|"Medium"|"Low";
  status:"To Do"|"In Progress"|"Completed";
  assignedTo?:{_id:string;fullName:string;username:string;department?:string};
  createdBy:{_id:string;fullName:string};
  sprint?:{_id:string;name:string};
  team?:{_id:string;name:string;color:string};
  deadline?:string; allocatedHours:number; loggedHours:number;
  comments:Comment[]; history:HistEntry[];
}
interface Todo {
  _id:string; text:string; done:boolean;
  priority:"High"|"Medium"|"Low";
  dueDate?:string; createdAt:string;
}

/* ── Styles ─────────────────────────────────────────────────────── */
const PRI:Record<string,string>     = { High:"bg-red-100 text-red-700", Medium:"bg-amber-100 text-amber-700", Low:"bg-blue-100 text-blue-700" };
const STA:Record<string,string>     = { "To Do":"bg-slate-100 text-slate-700","In Progress":"bg-blue-100 text-blue-700","Completed":"bg-emerald-100 text-emerald-700" };
const PRI_DOT:Record<string,string> = { High:"bg-red-500", Medium:"bg-amber-400", Low:"bg-blue-400" };
const PRI_BORDER:Record<string,string>= { High:"border-l-red-500", Medium:"border-l-amber-400", Low:"border-l-blue-400" };

export function TasksPage() {
  const { token, user, isAdmin } = useAuth();

  /* tasks */
  const [tasks,     setTasks]     = useState<Task[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [sprints,   setSprints]   = useState<any[]>([]);
  const [teams,     setTeams]     = useState<any[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [search,    setSearch]    = useState("");
  const [tab,       setTab]       = useState("all");
  const [taskOpen,  setTaskOpen]  = useState(false);
  const [editing,   setEditing]   = useState<Task|null>(null);
  const [detail,    setDetail]    = useState<Task|null>(null);
  const [comment,   setComment]   = useState("");
  const [sending,   setSending]   = useState(false);
  const [showHist,  setShowHist]  = useState(false);

  /* todos */
  const [todos,     setTodos]     = useState<Todo[]>([]);
  const [todoInput, setTodoInput] = useState("");
  const [todoPri,   setTodoPri]   = useState<"High"|"Medium"|"Low">("Medium");
  const [todoDue,   setTodoDue]   = useState("");
  const [todoSaving,setTodoSaving]= useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const now = new Date();

  /* ── Load data ─────────────────────────────────────────────────── */
  useEffect(() => {
    if (!token) return;
    (async () => {
      setLoading(true);
      try {
        const base = [
          apiFetch<Task[]>("/tasks",   token),
          apiFetch<any[]>("/sprints",  token),
          apiFetch<any[]>("/teams",    token),
        ];
        if (isAdmin) base.push(apiFetch<any[]>("/admin/employees", token));
        else         base.push(apiFetch<Todo[]>("/todos",           token));

        const [t, s, tm, last] = await Promise.all(base);
        setTasks(t); setSprints(s); setTeams(tm);
        if (isAdmin) setEmployees(last || []);
        else         setTodos(last    || []);
      } catch {}
      setLoading(false);
    })();
  }, [token, isAdmin]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [detail?.comments?.length]);

  /* ── Todo actions ──────────────────────────────────────────────── */
  const addTodo = async () => {
    if (!todoInput.trim()) return;
    setTodoSaving(true);
    try {
      const body: any = { text: todoInput.trim(), priority: todoPri };
      if (todoDue) body.dueDate = todoDue;
      const t = await apiFetch<Todo>("/todos", token!, { method:"POST", body:JSON.stringify(body) });
      setTodos(p => [t, ...p]);
      setTodoInput(""); setTodoDue("");
    } catch {}
    setTodoSaving(false);
  };

  const toggleTodo = async (todo: Todo) => {
    try {
      const u = await apiFetch<Todo>(`/todos/${todo._id}`, token!, {
        method:"PUT", body:JSON.stringify({ done: !todo.done }),
      });
      setTodos(p => p.map(t => t._id === todo._id ? u : t));
    } catch {}
  };

  const delTodo = async (id: string) => {
    try {
      await apiFetch(`/todos/${id}`, token!, { method:"DELETE" });
      setTodos(p => p.filter(t => t._id !== id));
    } catch {}
  };

  /* ── Task actions ──────────────────────────────────────────────── */
  const filtered = tasks.filter(t => {
    const matchTab    = tab === "all" || t.status === tab;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
                        (t.assignedTo?.fullName || "").toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true);
    const fd = new FormData(e.currentTarget);
    const body: any = {
      title: fd.get("title"), description: fd.get("description") || "",
      priority: fd.get("priority"), status: fd.get("status") || "To Do",
      allocatedHours: Number(fd.get("hours")) || 0,
    };
    const sprint = fd.get("sprint") as string;
    const assign = fd.get("assignedTo") as string;
    const team   = fd.get("team")       as string;
    const dead   = fd.get("deadline")   as string;
    if (sprint && sprint !== "none") body.sprint     = sprint;
    if (assign && assign !== "none") body.assignedTo = assign;
    if (team   && team   !== "none") body.team       = team;
    if (dead)                        body.deadline   = dead;
    try {
      if (editing) {
        const u = await apiFetch<Task>(`/tasks/${editing._id}`, token!, { method:"PUT",  body:JSON.stringify(body) });
        setTasks(p => p.map(t => t._id === editing._id ? u : t));
        if (detail?._id === editing._id) setDetail(u);
      } else {
        const c = await apiFetch<Task>("/tasks", token!, { method:"POST", body:JSON.stringify(body) });
        setTasks(p => [c, ...p]);
      }
      setTaskOpen(false); setEditing(null);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const changeStatus = async (task: Task, status: Task["status"]) => {
    try {
      const u = await apiFetch<Task>(`/tasks/${task._id}`, token!, { method:"PUT", body:JSON.stringify({ status }) });
      setTasks(p => p.map(t => t._id === task._id ? u : t));
      if (detail?._id === task._id) setDetail(u);
    } catch (e: any) { alert(e.message); }
  };

  const sendComment = async () => {
    if (!detail || !comment.trim()) return;
    setSending(true);
    try {
      const u = await apiFetch<Task>(`/tasks/${detail._id}/comment`, token!, {
        method:"POST", body:JSON.stringify({ text: comment.trim() }),
      });
      setTasks(p => p.map(t => t._id === u._id ? u : t));
      setDetail(u); setComment("");
    } catch (e: any) { alert(e.message); }
    setSending(false);
  };

  const delTask = async (id: string) => {
    if (!confirm("Delete this task?")) return;
    try {
      await apiFetch(`/tasks/${id}`, token!, { method:"DELETE" });
      setTasks(p => p.filter(t => t._id !== id));
      if (detail?._id === id) setDetail(null);
    } catch (e: any) { alert(e.message); }
  };

  const ini     = (n: string) => (n || "?").split(" ").map(x => x[0]).join("").toUpperCase().slice(0, 2);
  const timeAgo = (iso: string) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60)    return "just now";
    if (s < 3600)  return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return new Date(iso).toLocaleDateString("en-IN", { day:"numeric", month:"short" });
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="size-8 animate-spin text-blue-600" />
    </div>
  );

  /* Work summary for employee */
  const totalAllocated = tasks.reduce((s, t) => s + (t.allocatedHours || 0), 0);
  const totalLogged    = tasks.reduce((s, t) => s + (t.loggedHours    || 0), 0);
  const workPct        = totalAllocated > 0 ? Math.min(100, Math.round((totalLogged / totalAllocated) * 100)) : 0;

  const pendingTodos   = todos.filter(t => !t.done);
  const doneTodos      = todos.filter(t =>  t.done);

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin ? "Tasks" : "My Work"}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isAdmin ? "Manage and assign tasks to your team" : "Your tasks and personal to-do list"}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setEditing(null); setTaskOpen(true); }}
            className="bg-blue-600 hover:bg-blue-700 shadow-sm">
            <Plus className="size-4 mr-2" />New Task
          </Button>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════ */}
      {/* EMPLOYEE: Personal To-Do List                                */}
      {/* ════════════════════════════════════════════════════════════ */}
      {!isAdmin && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-0 pt-4 px-5">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <div className="w-7 h-7 bg-teal-50 rounded-lg flex items-center justify-center">
                  <ListTodo className="size-4 text-teal-600" />
                </div>
                My Personal To-Do List
              </CardTitle>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-teal-500" />
                  {pendingTodos.length} pending
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                  {doneTodos.length} done
                </span>
              </div>
            </div>
            {/* Progress bar */}
            {todos.length > 0 && (
              <div className="mt-3">
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-500 rounded-full transition-all duration-500"
                    style={{ width: `${todos.length > 0 ? (doneTodos.length / todos.length) * 100 : 0}%` }} />
                </div>
              </div>
            )}
          </CardHeader>
          <CardContent className="pt-4 px-5 pb-5 space-y-3">

            {/* Add input row */}
            <div className="flex gap-2 items-center p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className={`w-3 h-3 rounded-full shrink-0 ${PRI_DOT[todoPri]}`} />
              <Input
                value={todoInput}
                onChange={e => setTodoInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && addTodo()}
                placeholder="Add a to-do item and press Enter…"
                className="flex-1 border-0 bg-transparent p-0 h-auto text-sm focus-visible:ring-0 placeholder:text-slate-400"
              />
              <Select value={todoPri} onValueChange={(v: any) => setTodoPri(v)}>
                <SelectTrigger className="w-24 h-7 text-xs border-slate-200 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {(["High","Medium","Low"] as const).map(p => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${PRI_DOT[p]}`} />{p}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="date" value={todoDue} onChange={e => setTodoDue(e.target.value)}
                className="w-32 h-7 text-xs border-slate-200 bg-white" />
              <Button size="sm" onClick={addTodo}
                disabled={todoSaving || !todoInput.trim()}
                className="h-7 px-3 bg-teal-600 hover:bg-teal-700 shrink-0">
                {todoSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              </Button>
            </div>

            {/* Todo items */}
            {todos.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <ListTodo className="size-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Your to-do list is empty.</p>
                <p className="text-xs mt-0.5">Add your first item above!</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {/* Undone first, sorted by priority */}
                {[
                  ...pendingTodos.filter(t => t.priority === "High"),
                  ...pendingTodos.filter(t => t.priority === "Medium"),
                  ...pendingTodos.filter(t => t.priority === "Low"),
                  ...doneTodos,
                ].map(todo => {
                  const overdue = !todo.done && todo.dueDate && new Date(todo.dueDate) < now;
                  return (
                    <div key={todo._id}
                      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl border-l-[3px] transition-all ${
                        todo.done
                          ? "opacity-50 border-l-slate-200 bg-slate-50/50"
                          : overdue
                          ? `border-l-red-500 bg-red-50/40 hover:bg-red-50`
                          : `${PRI_BORDER[todo.priority]} bg-white hover:bg-slate-50 border border-slate-100`
                      }`}>
                      {/* Toggle button */}
                      <button onClick={() => toggleTodo(todo)}
                        className={`shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                          todo.done
                            ? "bg-emerald-500 border-emerald-500"
                            : overdue
                            ? "border-red-400 hover:border-red-600 hover:bg-red-100"
                            : "border-slate-300 hover:border-teal-500"
                        }`}>
                        {todo.done && <Check className="size-3 text-white" />}
                      </button>

                      {/* Priority dot */}
                      <div className={`w-2 h-2 rounded-full shrink-0 ${PRI_DOT[todo.priority]} ${todo.done ? "opacity-30" : ""}`} />

                      {/* Text */}
                      <p className={`flex-1 text-sm min-w-0 truncate ${
                        todo.done ? "line-through text-slate-400" : overdue ? "text-red-800 font-medium" : "text-slate-800"
                      }`}>
                        {todo.text}
                      </p>

                      {/* Priority badge */}
                      {!todo.done && (
                        <Badge className={`text-xs shrink-0 ${PRI[todo.priority]}`}>{todo.priority}</Badge>
                      )}

                      {/* Due date */}
                      {todo.dueDate && (
                        <span className={`text-xs shrink-0 flex items-center gap-0.5 ${
                          overdue ? "text-red-600 font-semibold" : "text-slate-400"
                        }`}>
                          {overdue && <AlertCircle className="size-3" />}
                          {new Date(todo.dueDate).toLocaleDateString("en-IN", { day:"numeric", month:"short" })}
                        </span>
                      )}

                      {/* Delete */}
                      <button onClick={() => delTodo(todo._id)}
                        className="shrink-0 opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center text-slate-300 hover:text-red-500 rounded-lg hover:bg-red-50 transition-all">
                        <X className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ════════════════════════════════════════════════════════════ */}
      {/* Work allocation summary bar (employee only)                  */}
      {/* ════════════════════════════════════════════════════════════ */}
      {!isAdmin && tasks.length > 0 && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="size-4 text-amber-500" />
                <p className="text-sm font-bold text-slate-800">Work Allocation</p>
              </div>
              <span className={`text-base font-bold ${workPct >= 100 ? "text-emerald-600" : "text-amber-600"}`}>
                {workPct}% complete
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
              <div
                className={`h-full rounded-full transition-all ${workPct >= 100 ? "bg-emerald-500" : workPct >= 60 ? "bg-blue-500" : "bg-amber-400"}`}
                style={{ width: `${workPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span><strong className="text-slate-700">{totalLogged}h</strong> logged</span>
              <span><strong className="text-slate-700">{totalAllocated}h</strong> allocated across {tasks.length} tasks</span>
              <span className={totalAllocated > totalLogged ? "text-amber-600" : "text-emerald-600"}>
                {totalAllocated > totalLogged ? `${totalAllocated - totalLogged}h remaining` : "All logged! ✓"}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ════════════════════════════════════════════════════════════ */}
      {/* Task stats cards                                             */}
      {/* ════════════════════════════════════════════════════════════ */}
      <div className={`grid gap-3 ${isAdmin ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-4"}`}>
        {[
          { label:"Total",       count: tasks.length,                                         bg:"bg-slate-50",    num:"text-slate-900"   },
          { label:"To Do",       count: tasks.filter(t => t.status === "To Do").length,       bg:"bg-amber-50",    num:"text-amber-700"   },
          { label:"In Progress", count: tasks.filter(t => t.status === "In Progress").length, bg:"bg-blue-50",     num:"text-blue-700"    },
          { label:"Completed",   count: tasks.filter(t => t.status === "Completed").length,   bg:"bg-emerald-50",  num:"text-emerald-700" },
        ].map(s => (
          <Card key={s.label}
            className="border-slate-200 bg-white cursor-pointer hover:shadow-sm transition-all"
            onClick={() => setTab(s.label === "Total" ? "all" : s.label)}>
            <CardContent className={`p-3 text-center rounded-xl ${tab === (s.label === "Total" ? "all" : s.label) ? s.bg : ""}`}>
              <p className={`text-2xl font-bold ${s.num}`}>{s.count}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={isAdmin ? "Search tasks or assignee…" : "Search your tasks…"}
            className="pl-9 h-9 bg-white" />
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="To Do">To Do</TabsTrigger>
            <TabsTrigger value="In Progress">In Progress</TabsTrigger>
            <TabsTrigger value="Completed">Done</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-16 text-center text-slate-400">
            <CheckSquare className="size-10 mx-auto mb-2 opacity-20" />
            <p className="text-sm">{search ? "No tasks match your search" : "No tasks found"}</p>
            {isAdmin && (
              <Button className="mt-3 bg-blue-600 hover:bg-blue-700" onClick={() => setTaskOpen(true)}>
                <Plus className="size-4 mr-2" />Create Task
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(task => {
            const alloc   = task.allocatedHours || 0;
            const logged  = task.loggedHours    || 0;
            const wPct    = alloc > 0 ? Math.min(100, Math.round((logged / alloc) * 100)) : 0;
            const overdue = task.status !== "Completed" && task.deadline && new Date(task.deadline) < now;
            return (
              <Card key={task._id}
                className={`border-slate-200 bg-white hover:shadow-md transition-all cursor-pointer ${overdue ? "border-red-200" : ""}`}
                onClick={() => { setDetail(task); setShowHist(false); }}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">

                      {/* Title row */}
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <h3 className="font-semibold text-slate-900 text-sm">{task.title}</h3>
                        {overdue && (
                          <span className="text-xs font-bold text-red-600 flex items-center gap-0.5">
                            <AlertCircle className="size-3" />OVERDUE
                          </span>
                        )}
                        {task.team && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-white"
                            style={{ backgroundColor: task.team.color }}>{task.team.name}</span>
                        )}
                      </div>

                      {task.description && (
                        <p className="text-xs text-slate-500 mb-2 line-clamp-1">{task.description}</p>
                      )}

                      {/* Badges */}
                      <div className="flex flex-wrap gap-2 mb-2">
                        {task.sprint && <Badge variant="outline" className="text-xs">{task.sprint.name}</Badge>}
                        <Badge className={`text-xs ${PRI[task.priority]}`}>
                          <Flag className="size-3 mr-1" />{task.priority}
                        </Badge>
                        <Badge className={`text-xs ${STA[task.status]}`}>{task.status}</Badge>
                      </div>

                      {/* Work progress bar */}
                      {alloc > 0 && (
                        <div className="mb-2">
                          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                            <span className="flex items-center gap-1">
                              <Clock className="size-3" />{logged}h / {alloc}h allocated
                            </span>
                            <span className={`font-bold ${wPct >= 100 ? "text-emerald-600" : "text-blue-600"}`}>{wPct}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${wPct >= 100 ? "bg-emerald-500" : wPct >= 60 ? "bg-blue-500" : "bg-amber-400"}`}
                              style={{ width: `${wPct}%` }} />
                          </div>
                        </div>
                      )}

                      {/* Meta */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        {task.assignedTo && (
                          <span className="flex items-center gap-1.5">
                            <Avatar className="size-5">
                              <AvatarFallback className="bg-blue-600 text-white text-xs">{ini(task.assignedTo.fullName)}</AvatarFallback>
                            </Avatar>
                            {task.assignedTo.fullName}
                            {task.assignedTo.department && <span className="text-slate-300">· {task.assignedTo.department}</span>}
                          </span>
                        )}
                        {task.deadline && (
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {new Date(task.deadline).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })}
                          </span>
                        )}
                        {task.comments.length > 0 && (
                          <span className="flex items-center gap-1">
                            <MessageSquare className="size-3 text-blue-500" />{task.comments.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Admin actions */}
                    <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                      {isAdmin && (
                        <>
                          <Button variant="ghost" size="icon" className="size-7"
                            onClick={() => { setEditing(task); setTaskOpen(true); }}>
                            <Edit className="size-3.5 text-slate-400" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-7"
                            onClick={() => delTask(task._id)}>
                            <Trash2 className="size-3.5 text-red-400" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Employee status buttons */}
                  {!isAdmin && task.status !== "Completed" && String(task.assignedTo?._id) === String(user?.id) && (
                    <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100" onClick={e => e.stopPropagation()}>
                      {task.status === "To Do" && (
                        <Button size="sm" variant="outline"
                          className="h-7 text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                          onClick={() => changeStatus(task, "In Progress")}>
                          Start Task
                        </Button>
                      )}
                      {task.status === "In Progress" && (
                        <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => changeStatus(task, "Completed")}>
                          <Check className="size-3 mr-1" />Mark Complete
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Task Detail Dialog ─────────────────────────────────────── */}
      {detail && (
        <Dialog open={!!detail} onOpenChange={() => { setDetail(null); setComment(""); setShowHist(false); }}>
          <DialogContent className="max-w-2xl bg-white flex flex-col max-h-[90vh]">
            <DialogHeader>
              <div className="flex items-start gap-3 pr-8">
                <DialogTitle className="text-base leading-snug flex-1">{detail.title}</DialogTitle>
                {isAdmin && (
                  <Button size="sm" variant="outline" className="shrink-0 h-7 text-xs"
                    onClick={() => { setEditing(detail); setTaskOpen(true); }}>
                    <Edit className="size-3 mr-1" />Edit
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge className={`text-xs ${PRI[detail.priority]}`}>{detail.priority}</Badge>
                <Badge className={`text-xs ${STA[detail.status]}`}>{detail.status}</Badge>
                {detail.sprint && <Badge variant="outline" className="text-xs">{detail.sprint.name}</Badge>}
                {detail.team && <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-white" style={{ backgroundColor: detail.team.color }}>{detail.team.name}</span>}
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 min-h-0 pr-1">
              {/* Info block */}
              <div className="bg-slate-50 rounded-xl p-4 space-y-3">
                {detail.description && <p className="text-sm text-slate-700">{detail.description}</p>}
                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                  {detail.assignedTo && (
                    <span className="flex items-center gap-1.5">
                      <Avatar className="size-5"><AvatarFallback className="bg-blue-600 text-white text-xs">{ini(detail.assignedTo.fullName)}</AvatarFallback></Avatar>
                      <strong>{detail.assignedTo.fullName}</strong>
                      {detail.assignedTo.department && <span className="text-slate-400">· {detail.assignedTo.department}</span>}
                    </span>
                  )}
                  {detail.deadline && (
                    <span>Due: <strong>{new Date(detail.deadline).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })}</strong></span>
                  )}
                </div>

                {/* Work allocation detail */}
                {detail.allocatedHours > 0 && (() => {
                  const p = Math.min(100, Math.round((detail.loggedHours / detail.allocatedHours) * 100));
                  return (
                    <div className="pt-2 border-t border-slate-200">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <Clock className="size-3.5 text-blue-500" />Work Allocation
                        </span>
                        <span className="text-slate-500">{detail.loggedHours}h / {detail.allocatedHours}h ({p}%)</span>
                      </div>
                      <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${p >= 100 ? "bg-emerald-500" : p >= 60 ? "bg-blue-500" : "bg-amber-400"}`}
                          style={{ width: `${p}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-slate-400 mt-1">
                        <span>{detail.loggedHours}h logged</span>
                        <span>{Math.max(0, detail.allocatedHours - detail.loggedHours)}h remaining</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Status controls */}
              {isAdmin && (
                <div className="flex flex-wrap gap-2">
                  {(["To Do","In Progress","Completed"] as Task["status"][]).map(s => (
                    <Button key={s} size="sm" variant={detail.status === s ? "default" : "outline"}
                      className={`h-7 text-xs ${detail.status === s ? "bg-blue-600 hover:bg-blue-700" : ""}`}
                      onClick={() => changeStatus(detail, s)}>{s}</Button>
                  ))}
                </div>
              )}
              {!isAdmin && detail.status !== "Completed" && String(detail.assignedTo?._id) === String(user?.id) && (
                <div className="flex gap-2">
                  {detail.status === "To Do" && (
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => changeStatus(detail, "In Progress")}>Start Task</Button>
                  )}
                  {detail.status === "In Progress" && (
                    <Button size="sm" className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => changeStatus(detail, "Completed")}>
                      <Check className="size-3 mr-1" />Mark Complete
                    </Button>
                  )}
                </div>
              )}

              {/* Comments */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Comments ({detail.comments.length})</p>
                {detail.comments.length === 0 && <p className="text-xs text-slate-400 py-2">No comments yet.</p>}
                {detail.comments.map(c => (
                  <div key={c._id} className={`flex gap-2.5 ${c.author.role === "ADMIN" ? "flex-row-reverse" : ""}`}>
                    <Avatar className="size-7 shrink-0">
                      <AvatarFallback className={`text-xs font-bold text-white ${c.author.role === "ADMIN" ? "bg-violet-600" : "bg-blue-600"}`}>
                        {ini(c.author.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`rounded-xl px-3 py-2 max-w-sm border ${c.author.role === "ADMIN" ? "bg-violet-50 border-violet-100" : "bg-slate-50 border-slate-100"}`}>
                      <p className="text-xs font-semibold text-slate-800">
                        {c.author.fullName}
                        {c.author.role === "ADMIN" && <span className="text-violet-600 ml-1">(Admin)</span>}
                        <span className="text-slate-400 font-normal ml-1">{timeAgo(c.createdAt)}</span>
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">{c.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* History */}
              <div>
                <button className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wide w-full"
                  onClick={() => setShowHist(h => !h)}>
                  <History className="size-3.5" />History ({detail.history.length})
                  {showHist ? <ChevronUp className="size-3.5 ml-auto" /> : <ChevronDown className="size-3.5 ml-auto" />}
                </button>
                {showHist && (
                  <div className="mt-2 space-y-1.5">
                    {detail.history.length === 0 && <p className="text-xs text-slate-400">No history.</p>}
                    {[...detail.history].reverse().map(h => (
                      <div key={h._id} className="flex items-center gap-2 text-xs text-slate-500 py-1.5 border-b border-slate-50">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                        <span className="font-medium text-slate-700">{h.changedBy?.fullName || "System"}</span>
                        changed <strong>{h.field}</strong>
                        {h.from && <> from <span className="font-medium">{h.from}</span></>}
                        {" → "}<span className="font-medium text-blue-600">{h.to}</span>
                        <span className="ml-auto shrink-0">{timeAgo(h.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Comment input */}
            <div className="flex gap-2 pt-3 border-t border-slate-100 shrink-0">
              <Input value={comment} onChange={e => setComment(e.target.value)}
                placeholder="Add a comment…" className="flex-1 h-9 text-sm bg-white"
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendComment()} />
              <Button className="h-9 w-9 bg-blue-600 hover:bg-blue-700 shrink-0 p-0"
                onClick={sendComment} disabled={sending || !comment.trim()}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ── Add/Edit Task Dialog ───────────────────────────────────── */}
      <Dialog open={taskOpen} onOpenChange={o => { setTaskOpen(o); if (!o) setEditing(null); }}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{editing ? "Edit Task" : "New Task"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Title *</Label>
              <Input name="title" defaultValue={editing?.title} required className="bg-white" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Description</Label>
              <Textarea name="description" defaultValue={editing?.description} rows={2} className="bg-white resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Priority</Label>
                <Select name="priority" defaultValue={editing?.priority || "Medium"}>
                  <SelectTrigger className="bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    {["High","Medium","Low"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Status</Label>
                <Select name="status" defaultValue={editing?.status || "To Do"}>
                  <SelectTrigger className="bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    {["To Do","In Progress","Completed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Assign To</Label>
                <Select name="assignedTo" defaultValue={editing?.assignedTo?._id || "none"}>
                  <SelectTrigger className="bg-white"><SelectValue placeholder="Select employee…" /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="none">Unassigned</SelectItem>
                    {employees.map(e => (
                      <SelectItem key={e._id} value={e._id}>
                        {e.fullName}{e.department ? ` · ${e.department}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Team</Label>
                <Select name="team" defaultValue={editing?.team?._id || "none"}>
                  <SelectTrigger className="bg-white"><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="none">No Team</SelectItem>
                    {teams.map(t => <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Sprint</Label>
                <Select name="sprint" defaultValue={editing?.sprint?._id || "none"}>
                  <SelectTrigger className="bg-white"><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="none">No Sprint</SelectItem>
                    {sprints.map(s => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Deadline</Label>
                <Input name="deadline" type="date" defaultValue={editing?.deadline?.slice(0, 10)} className="bg-white" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label className="text-sm font-medium">Allocated Hours</Label>
                <Input name="hours" type="number" min="0" defaultValue={editing?.allocatedHours || ""}
                  placeholder="How many hours for this task?" className="bg-white" />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-sm" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2" />}
                {editing ? "Save Changes" : "Create Task"}
              </Button>
              <Button type="button" variant="outline" onClick={() => { setTaskOpen(false); setEditing(null); }}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
