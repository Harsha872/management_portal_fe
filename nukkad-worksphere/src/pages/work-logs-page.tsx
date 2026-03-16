import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge }    from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Clock, Edit, Trash2, MessageSquare, Send, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Comment { _id:string; author:{fullName:string;role:string}; text:string; createdAt:string; }
interface WorkLog {
  _id:string; task:string; logType:string; date:string;
  startTime:string; endTime:string; hours:number; description:string;
  user:{fullName:string}; comments:Comment[];
}

const LOG_TYPES = ["Development","Testing","Design","Meeting","Documentation","Review","Other"];
const TYPE_COLOR: Record<string,string> = {
  Development:"bg-blue-100 text-blue-700",   Testing:"bg-purple-100 text-purple-700",
  Design:"bg-pink-100 text-pink-700",         Meeting:"bg-orange-100 text-orange-700",
  Documentation:"bg-teal-100 text-teal-700", Review:"bg-indigo-100 text-indigo-700",
  Other:"bg-slate-100 text-slate-600",
};

export function WorkLogsPage() {
  const { token, isAdmin } = useAuth();
  const [logs,    setLogs]    = useState<WorkLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [open,    setOpen]    = useState(false);
  const [editing, setEditing] = useState<WorkLog|null>(null);
  const [viewing, setViewing] = useState<WorkLog|null>(null);
  const [reply,   setReply]   = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try { setLogs(await apiFetch<WorkLog[]>("/work-logs", token!)); }
      catch {}
      setLoading(false);
    };
    load();
  }, [token]);

  useEffect(() => { bottomRef.current?.scrollIntoView({behavior:"smooth"}); }, [viewing?.comments]);

  const calcHours = (start:string, end:string) => {
    const [sh,sm] = start.split(":").map(Number);
    const [eh,em] = end.split(":").map(Number);
    return Math.max(0, Math.round(((eh*60+em)-(sh*60+sm))/60*10)/10);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true);
    const fd    = new FormData(e.currentTarget);
    const start = fd.get("start") as string;
    const end   = fd.get("end")   as string;
    const body  = {
      task:        fd.get("task"),
      logType:     fd.get("logType"),
      date:        fd.get("date") || new Date().toISOString().slice(0,10),
      startTime:   start,
      endTime:     end,
      hours:       calcHours(start, end),
      description: fd.get("description") || "",
    };
    try {
      if (editing) {
        const u = await apiFetch<WorkLog>(`/work-logs/${editing._id}`, token!, {method:"PUT",body:JSON.stringify(body)});
        setLogs(p => p.map(l => l._id === editing._id ? u : l));
      } else {
        const c = await apiFetch<WorkLog>("/work-logs", token!, {method:"POST",body:JSON.stringify(body)});
        setLogs(p => [c, ...p]);
      }
      setOpen(false); setEditing(null);
    } catch (e:any) { alert(e.message); }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this log?")) return;
    try {
      await apiFetch(`/work-logs/${id}`, token!, {method:"DELETE"});
      setLogs(p => p.filter(l => l._id !== id));
    } catch (e:any) { alert(e.message); }
  };

  const sendComment = async () => {
    if (!viewing || !reply.trim()) return;
    setSending(true);
    try {
      const u = await apiFetch<WorkLog>(`/work-logs/${viewing._id}/comment`, token!, {method:"POST",body:JSON.stringify({text:reply.trim()})});
      setLogs(p => p.map(l => l._id === viewing._id ? u : l));
      setViewing(u); setReply("");
    } catch (e:any) { alert(e.message); }
    setSending(false);
  };

  const totalHours = logs.reduce((s,l)=>s+l.hours,0);
  const byDate = logs.reduce<Record<string,WorkLog[]>>((acc,l) => {
    const d = new Date(l.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
    if (!acc[d]) acc[d] = []; acc[d].push(l); return acc;
  }, {});

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Work Logs</h1>
          <p className="text-slate-500 text-sm mt-1">{isAdmin ? "All team work logs" : "Your daily work hours"}</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="size-4 mr-2"/>Log Hours
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label:"Total Hours",    value:`${totalHours}h` },
          { label:"Total Entries",  value:logs.length },
          { label:"Total Comments", value:logs.reduce((s,l)=>s+l.comments.length,0) },
        ].map(s => (
          <Card key={s.label} className="border-slate-200 bg-white">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {logs.length === 0 && (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-16 text-center text-slate-400">
            <Clock className="size-10 mx-auto mb-2 opacity-30"/>
            <p>No work logs yet</p>
            <Button className="mt-3 bg-blue-600 hover:bg-blue-700" onClick={() => setOpen(true)}><Plus className="size-4 mr-2"/>Log Your First Hours</Button>
          </CardContent>
        </Card>
      )}

      {Object.entries(byDate).map(([date, dayLogs]) => (
        <div key={date}>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-700">{date}</h3>
            <div className="flex-1 border-t border-slate-200"/>
            <span className="text-xs text-slate-400">{dayLogs.reduce((s,l)=>s+l.hours,0)}h</span>
          </div>
          <div className="space-y-2">
            {dayLogs.map(log => (
              <Card key={log._id} className="border-slate-200 bg-white hover:border-blue-200 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-semibold text-slate-900 text-sm">{log.task}</span>
                        <Badge className={`text-xs ${TYPE_COLOR[log.logType]||"bg-slate-100 text-slate-600"}`}>{log.logType}</Badge>
                        {isAdmin && <span className="text-xs text-slate-400">by {log.user.fullName}</span>}
                      </div>
                      {log.description && <p className="text-xs text-slate-500">{log.description}</p>}
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Clock className="size-3"/>{log.startTime}–{log.endTime}</span>
                        <span className="font-semibold text-blue-600">{log.hours}h</span>
                        {log.comments.length > 0 && <span className="flex items-center gap-1"><MessageSquare className="size-3"/>{log.comments.length}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => setViewing(log)}>
                        <MessageSquare className={`size-3.5 ${log.comments.length>0?"text-blue-500":"text-slate-400"}`}/>
                      </Button>
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => { setEditing(log); setOpen(true); }}>
                        <Edit className="size-3.5 text-slate-400"/>
                      </Button>
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => del(log._id)}>
                        <Trash2 className="size-3.5 text-red-400"/>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}

      {/* Add/Edit */}
      <Dialog open={open} onOpenChange={o => { setOpen(o); if(!o) setEditing(null); }}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader><DialogTitle>{editing ? "Edit Work Log" : "Log Work Hours"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1.5"><Label>Task / Activity *</Label><Input name="task" defaultValue={editing?.task} placeholder="What did you work on?" required/></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select name="logType" defaultValue={editing?.logType || "Development"}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>{LOG_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Date</Label><Input name="date" type="date" defaultValue={editing?.date?.slice(0,10) || new Date().toISOString().slice(0,10)}/></div>
              <div className="space-y-1.5"><Label>Start *</Label><Input name="start" type="time" defaultValue={editing?.startTime || "09:00"} required/></div>
              <div className="space-y-1.5"><Label>End *</Label><Input name="end" type="time" defaultValue={editing?.endTime || "17:00"} required/></div>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Textarea name="description" defaultValue={editing?.description} rows={2}/></div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2"/>}{editing ? "Save" : "Save Log"}
              </Button>
              <Button type="button" variant="outline" onClick={() => { setOpen(false); setEditing(null); }}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Comments viewer */}
      {viewing && (
        <Dialog open={!!viewing} onOpenChange={() => { setViewing(null); setReply(""); }}>
          <DialogContent className="max-w-md bg-white flex flex-col max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="text-base">{viewing.task}</DialogTitle>
            </DialogHeader>
            <div className="bg-slate-50 rounded-xl p-3 text-sm shrink-0">
              <p className="text-slate-500"><span className="font-medium text-slate-700">Type:</span> {viewing.logType}</p>
              <p className="text-slate-500"><span className="font-medium text-slate-700">Time:</span> {viewing.startTime}–{viewing.endTime} ({viewing.hours}h)</p>
              <p className="text-slate-500"><span className="font-medium text-slate-700">By:</span> {viewing.user.fullName}</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Comments ({viewing.comments.length})</p>
              {viewing.comments.length === 0 && <p className="text-xs text-slate-400">No comments yet. {isAdmin ? "Add feedback below." : ""}</p>}
              {viewing.comments.map(c => (
                <div key={c._id} className="flex gap-2">
                  <Avatar className="size-6 shrink-0">
                    <AvatarFallback className={`text-xs font-bold text-white ${c.author.role==="ADMIN"?"bg-violet-600":"bg-blue-600"}`}>
                      {c.author.fullName.split(" ").map(n=>n[0]).join("").slice(0,2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`rounded-xl px-3 py-2 flex-1 border ${c.author.role==="ADMIN"?"bg-violet-50 border-violet-100":"bg-slate-50 border-slate-100"}`}>
                    <p className="text-xs font-semibold text-slate-800">
                      {c.author.fullName}{c.author.role==="ADMIN" && <span className="text-violet-600 ml-1">(Admin)</span>}
                      <span className="text-slate-400 font-normal ml-1">{new Date(c.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span>
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">{c.text}</p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef}/>
            </div>
            <div className="flex gap-2 pt-3 border-t border-slate-100 shrink-0">
              <Input value={reply} onChange={e=>setReply(e.target.value)} placeholder="Add a comment…" className="flex-1 h-9 text-sm bg-white"
                onKeyDown={e => e.key==="Enter" && !e.shiftKey && sendComment()}/>
              <Button className="h-9 w-9 bg-blue-600 hover:bg-blue-700 shrink-0 p-0" onClick={sendComment} disabled={sending}>
                {sending ? <Loader2 className="size-4 animate-spin"/> : <Send className="size-4"/>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
