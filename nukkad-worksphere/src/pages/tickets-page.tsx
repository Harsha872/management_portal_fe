import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, MessageSquare, Search, Trash2, Send, Loader2, AlertCircle, Clock, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Reply  { _id:string; author:{_id:string;fullName:string;role:string}; text:string; createdAt:string; }
interface Ticket {
  _id:string; title:string; description:string;
  priority:"High"|"Medium"|"Low"; status:"Open"|"In Progress"|"Resolved"|"Closed";
  raisedBy:{_id:string;fullName:string;username:string}; replies:Reply[]; createdAt:string;
}

const PRI: Record<string,string> = { High:"bg-red-100 text-red-700", Medium:"bg-orange-100 text-orange-700", Low:"bg-blue-100 text-blue-700" };
const STA: Record<string,string> = { "Open":"bg-blue-100 text-blue-700","In Progress":"bg-yellow-100 text-yellow-700","Resolved":"bg-green-100 text-green-700","Closed":"bg-slate-100 text-slate-500" };

export function TicketsPage() {
  const { token, user, isAdmin } = useAuth();
  const [tickets,  setTickets]   = useState<Ticket[]>([]);
  const [loading,  setLoading]   = useState(true);
  const [saving,   setSaving]    = useState(false);
  const [search,   setSearch]    = useState("");
  const [tab,      setTab]       = useState("all");
  const [selected, setSelected]  = useState<Ticket|null>(null);
  const [newOpen,  setNewOpen]   = useState(false);
  const [reply,    setReply]     = useState("");
  const [sending,  setSending]   = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try { setTickets(await apiFetch<Ticket[]>("/tickets", token!)); }
      catch {}
      setLoading(false);
    };
    load();
  }, [token]);

  useEffect(() => { bottomRef.current?.scrollIntoView({behavior:"smooth"}); }, [selected?.replies]);

  const filtered = tickets.filter(t => {
    const matchTab    = tab === "all" || t.status === tab;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  const createTicket = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true);
    const fd = new FormData(e.currentTarget);
    try {
      const c = await apiFetch<Ticket>("/tickets", token!, {
        method:"POST", body:JSON.stringify({title:fd.get("title"),description:fd.get("description"),priority:fd.get("priority")}),
      });
      setTickets(p => [c, ...p]);
      setNewOpen(false);
      (e.target as HTMLFormElement).reset();
    } catch (e:any) { alert(e.message); }
    setSaving(false);
  };

  const updateStatus = async (id: string, status: Ticket["status"]) => {
    try {
      const u = await apiFetch<Ticket>(`/tickets/${id}/status`, token!, {method:"PUT",body:JSON.stringify({status})});
      setTickets(p => p.map(t => t._id===id ? u : t));
      setSelected(prev => prev?._id===id ? u : prev);
    } catch (e:any) { alert(e.message); }
  };

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      const u = await apiFetch<Ticket>(`/tickets/${selected._id}/reply`, token!, {method:"POST",body:JSON.stringify({text:reply.trim()})});
      setTickets(p => p.map(t => t._id===selected._id ? u : t));
      setSelected(u); setReply("");
    } catch (e:any) { alert(e.message); }
    setSending(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this ticket?")) return;
    try {
      await apiFetch(`/tickets/${id}`, token!, {method:"DELETE"});
      setTickets(p => p.filter(t => t._id !== id));
      if (selected?._id === id) setSelected(null);
    } catch (e:any) { alert(e.message); }
  };

  const initials = (n: string) => n.split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2);

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Support Tickets</h1>
          <p className="text-slate-500 text-sm mt-1">{isAdmin ? "Manage all support tickets" : "Raise and track your issues"}</p>
        </div>
        <Button onClick={() => setNewOpen(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="size-4 mr-2"/>New Ticket
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label:"Total",       val:tickets.length },
          { label:"Open",        val:tickets.filter(t=>t.status==="Open").length },
          { label:"In Progress", val:tickets.filter(t=>t.status==="In Progress").length },
          { label:"Resolved",    val:tickets.filter(t=>t.status==="Resolved").length },
        ].map(s => (
          <Card key={s.label} className="border-slate-200 bg-white">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold text-slate-900">{s.val}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400"/>
          <Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tickets…" className="pl-9 h-9 bg-white"/>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="Open">Open</TabsTrigger>
            <TabsTrigger value="In Progress">In Progress</TabsTrigger>
            <TabsTrigger value="Resolved">Resolved</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-16 text-center text-slate-400">
            <MessageSquare className="size-10 mx-auto mb-2 opacity-30"/>
            <p>No tickets found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(ticket => (
            <Card key={ticket._id} className="border-slate-200 bg-white hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelected(ticket)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3 flex-1 min-w-0">
                    <div className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${STA[ticket.status]}`}>
                      {ticket.status === "Open" ? <AlertCircle className="size-4"/> :
                       ticket.status === "In Progress" ? <Clock className="size-4"/> :
                       <CheckCircle className="size-4"/>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 text-sm">{ticket.title}</h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{ticket.description}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge className={`text-xs ${PRI[ticket.priority]}`}>{ticket.priority}</Badge>
                        <Badge className={`text-xs ${STA[ticket.status]}`}>{ticket.status}</Badge>
                        <span className="text-xs text-slate-400 flex items-center gap-1"><MessageSquare className="size-3"/>{ticket.replies.length}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="size-6"><AvatarFallback className="bg-blue-600 text-white text-xs">{initials(ticket.raisedBy.fullName)}</AvatarFallback></Avatar>
                      <span className="text-xs text-slate-500 hidden sm:block">{ticket.raisedBy.fullName.split(" ")[0]}</span>
                    </div>
                    <p className="text-xs text-slate-400">{new Date(ticket.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</p>
                    {(isAdmin || ticket.raisedBy._id === user?.id) && (
                      <Button variant="ghost" size="icon" className="size-6"
                        onClick={e => { e.stopPropagation(); del(ticket._id); }}>
                        <Trash2 className="size-3 text-red-400"/>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Ticket detail dialog */}
      {selected && (
        <Dialog open={!!selected} onOpenChange={() => { setSelected(null); setReply(""); }}>
          <DialogContent className="max-w-lg bg-white flex flex-col max-h-[85vh]">
            <DialogHeader>
              <DialogTitle className="text-base leading-snug">{selected.title}</DialogTitle>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge className={`text-xs ${PRI[selected.priority]}`}>{selected.priority} Priority</Badge>
                <Badge className={`text-xs ${STA[selected.status]}`}>{selected.status}</Badge>
                <span className="text-xs text-slate-400">by {selected.raisedBy.fullName}</span>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-700">{selected.description}</div>
              {/* Admin status controls */}
              {isAdmin && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Update Status</p>
                  <div className="flex flex-wrap gap-2">
                    {(["Open","In Progress","Resolved","Closed"] as Ticket["status"][]).map(s => (
                      <Button key={s} size="sm"
                        className={`h-7 text-xs ${selected.status===s ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
                        variant={selected.status===s ? "default" : "outline"}
                        onClick={() => updateStatus(selected._id, s)}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {/* Replies */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Replies ({selected.replies.length})</p>
                {selected.replies.length === 0 && <p className="text-xs text-slate-400">No replies yet.</p>}
                {selected.replies.map(r => (
                  <div key={r._id} className={`flex gap-2.5 ${r.author.role==="ADMIN" ? "flex-row-reverse" : ""}`}>
                    <Avatar className="size-7 shrink-0">
                      <AvatarFallback className={`text-xs font-bold text-white ${r.author.role==="ADMIN"?"bg-violet-600":"bg-blue-600"}`}>
                        {initials(r.author.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`rounded-xl px-3 py-2 max-w-xs border ${r.author.role==="ADMIN"?"bg-violet-50 border-violet-100":"bg-slate-50 border-slate-100"}`}>
                      <p className="text-xs font-semibold text-slate-800">
                        {r.author.fullName}{r.author.role==="ADMIN" && <span className="text-violet-600 ml-1">(Admin)</span>}
                        <span className="text-slate-400 font-normal ml-1">{new Date(r.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span>
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">{r.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef}/>
              </div>
            </div>
            <div className="flex gap-2 pt-3 border-t border-slate-100 shrink-0">
              <Input value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a reply…" className="flex-1 h-9 text-sm bg-white"
                onKeyDown={e => e.key==="Enter" && !e.shiftKey && sendReply()}/>
              <Button className="h-9 w-9 bg-blue-600 hover:bg-blue-700 shrink-0 p-0" onClick={sendReply} disabled={sending}>
                {sending ? <Loader2 className="size-4 animate-spin"/> : <Send className="size-4"/>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create ticket */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader><DialogTitle>Create Support Ticket</DialogTitle></DialogHeader>
          <form onSubmit={createTicket} className="space-y-3">
            <div className="space-y-1.5"><Label>Title *</Label><Input name="title" placeholder="Brief description of the issue" required/></div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select name="priority" defaultValue="Medium">
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">High — Blocking work</SelectItem>
                  <SelectItem value="Medium">Medium — Can work around</SelectItem>
                  <SelectItem value="Low">Low — Minor issue</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Description *</Label><Textarea name="description" rows={4} required/></div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2"/>}Submit Ticket
              </Button>
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
