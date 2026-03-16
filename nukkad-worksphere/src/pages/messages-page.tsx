import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button }  from "@/components/ui/button";
import { Input }   from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge }   from "@/components/ui/badge";
import { Send, Loader2, MessageSquare, Users, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Person  { _id:string; fullName:string; username:string; role:string; }
interface Message { _id:string; from:Person; to:Person; text:string; createdAt:string; read:boolean; }
interface Convo   { person:Person; lastMessage:string; lastAt:string; unread:number; }

export function MessagesPage() {
  const { token, user, isAdmin } = useAuth();
  const [allPeople,  setAllPeople]  = useState<Person[]>([]);
  const [convos,     setConvos]     = useState<Convo[]>([]);
  const [selected,   setSelected]   = useState<Person|null>(null);
  const [messages,   setMessages]   = useState<Message[]>([]);
  const [text,       setText]       = useState("");
  const [loading,    setLoading]    = useState(true);
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [sending,    setSending]    = useState(false);
  const [search,     setSearch]     = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const initials = (n: string) => n.split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2);

  const refreshInbox = useCallback(async () => {
    try { setConvos(await apiFetch<Convo[]>("/messages/inbox", token!)); }
    catch {}
  }, [token]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [inbox, people] = await Promise.all([
          apiFetch<Convo[]>("/messages/inbox", token!),
          isAdmin
            ? apiFetch<Person[]>("/admin/employees", token!)
            : apiFetch<Person[]>("/admin/employees", token!).catch(() => [] as Person[]),
        ]);
        setConvos(inbox);
        setAllPeople(people);
      } catch {}
      setLoading(false);
    };
    init();
  }, [token, isAdmin]);

  // Poll for new messages every 15s when a conversation is open
  useEffect(() => {
    if (!selected) return;
    const id = setInterval(async () => {
      try {
        const msgs = await apiFetch<Message[]>(`/messages/${selected._id}`, token!);
        setMessages(msgs);
        await refreshInbox();
      } catch {}
    }, 15000);
    return () => clearInterval(id);
  }, [selected, token, refreshInbox]);

  useEffect(() => { bottomRef.current?.scrollIntoView({behavior:"smooth"}); }, [messages]);

  const openConvo = async (person: Person) => {
    setSelected(person);
    setLoadingMsg(true);
    try {
      const msgs = await apiFetch<Message[]>(`/messages/${person._id}`, token!);
      setMessages(msgs);
      await refreshInbox();
    } catch {}
    setLoadingMsg(false);
  };

  const send = async () => {
    if (!selected || !text.trim()) return;
    setSending(true);
    try {
      const msg = await apiFetch<Message>("/messages", token!, {
        method:"POST", body:JSON.stringify({to:selected._id, text:text.trim()}),
      });
      setMessages(p => [...p, msg]);
      setText("");
      await refreshInbox();
    } catch (e:any) { alert(e.message); }
    setSending(false);
  };

  // Build sidebar people list: inbox conversations + all employees (for admin) / admins from inbox (for employee)
  const sidebarPeople: Person[] = [];
  const seen = new Set<string>();
  for (const c of convos) {
    if (!seen.has(c.person._id)) { sidebarPeople.push(c.person); seen.add(c.person._id); }
  }
  for (const p of allPeople) {
    if (!seen.has(p._id) && p._id !== user?.id) { sidebarPeople.push(p); seen.add(p._id); }
  }

  const filteredPeople = sidebarPeople.filter(p =>
    p.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.username.toLowerCase().includes(search.toLowerCase())
  );

  const getUnread   = (id:string) => convos.find(c=>c.person._id===id)?.unread || 0;
  const getLastMsg  = (id:string) => convos.find(c=>c.person._id===id)?.lastMessage || "";
  const getLastTime = (id:string) => {
    const t = convos.find(c=>c.person._id===id)?.lastAt;
    if (!t) return "";
    const d = new Date(t);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
    return d.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Messages</h1>
        <p className="text-slate-500 text-sm mt-1">{isAdmin ? "Direct messages with your employees" : "Messages from your team"}</p>
      </div>

      <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[450px]">

        {/* People sidebar */}
        <div className="w-72 shrink-0 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400"/>
              <Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search people…" className="pl-9 h-8 text-sm bg-slate-50"/>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredPeople.length === 0 && (
              <div className="p-6 text-center text-sm text-slate-400">
                <Users className="size-8 mx-auto mb-2 opacity-30"/>
                {isAdmin ? "No employees yet" : "No conversations yet"}
              </div>
            )}
            {filteredPeople.map(person => {
              const unread   = getUnread(person._id);
              const lastMsg  = getLastMsg(person._id);
              const lastTime = getLastTime(person._id);
              const isActive = selected?._id === person._id;
              return (
                <button key={person._id} onClick={() => openConvo(person)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0
                    ${isActive ? "bg-blue-50" : ""}`}>
                  <div className="relative shrink-0">
                    <Avatar className="size-9">
                      <AvatarFallback className={`font-bold text-sm text-white ${person.role==="ADMIN"?"bg-violet-600":"bg-blue-600"}`}>
                        {initials(person.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center font-bold">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-semibold truncate ${isActive?"text-blue-700":"text-slate-900"}`}>{person.fullName}</p>
                      {lastTime && <span className="text-xs text-slate-400 shrink-0 ml-1">{lastTime}</span>}
                    </div>
                    <p className={`text-xs truncate mt-0.5 ${unread>0?"text-slate-700 font-medium":"text-slate-400"}`}>
                      {lastMsg || `@${person.username}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat window */}
        <div className="flex-1 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <MessageSquare className="size-12 mx-auto mb-3 opacity-30"/>
                <p className="font-medium">{isAdmin ? "Select an employee to message" : "Select a conversation"}</p>
                <p className="text-sm mt-1">Messages are private and direct</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3 bg-white shrink-0">
                <Avatar className="size-9">
                  <AvatarFallback className={`font-bold text-sm text-white ${selected.role==="ADMIN"?"bg-violet-600":"bg-blue-600"}`}>
                    {initials(selected.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-slate-900">{selected.fullName}</p>
                  <p className="text-xs text-slate-400">@{selected.username} · {selected.role==="ADMIN"?"Administrator":"Employee"}</p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                {loadingMsg ? (
                  <div className="flex justify-center pt-8"><Loader2 className="size-6 animate-spin text-blue-600"/></div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                    Start the conversation with {selected.fullName.split(" ")[0]}
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMe = msg.from._id === user?.id;
                    return (
                      <div key={msg._id} className={`flex ${isMe?"justify-end":"justify-start"}`}>
                        <div className={`flex flex-col gap-1 max-w-xs lg:max-w-md ${isMe?"items-end":"items-start"}`}>
                          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMe
                              ? "bg-blue-600 text-white rounded-br-sm"
                              : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                          }`}>
                            {msg.text}
                          </div>
                          <p className="text-xs text-slate-400 px-1">
                            {new Date(msg.createdAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef}/>
              </div>

              {/* Input */}
              <div className="px-4 py-3 border-t border-slate-100 bg-white flex gap-2 shrink-0">
                <Input
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder={`Message ${selected.fullName.split(" ")[0]}…`}
                  className="flex-1 bg-slate-50 border-slate-200"
                  onKeyDown={e => e.key==="Enter" && !e.shiftKey && send()}
                />
                <Button onClick={send} disabled={sending || !text.trim()}
                  className="bg-blue-600 hover:bg-blue-700 h-9 w-9 p-0 shrink-0">
                  {sending ? <Loader2 className="size-4 animate-spin"/> : <Send className="size-4"/>}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
