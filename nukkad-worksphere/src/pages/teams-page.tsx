import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Plus, Edit, Trash2, Users, Trophy,
  UserMinus, UserPlus, Loader2, ShieldCheck, Crown,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface TeamMember {
  _id: string; fullName: string; username: string;
  department?: string; jobTitle?: string; status: string; isOnline?: boolean;
}
interface Team {
  _id: string; name: string; description: string; color: string; isPredefined?: boolean;
  lead?: { _id: string; fullName: string; email?: string };
  members: TeamMember[];
  createdBy: { fullName: string };
  taskCount: number; completedTasks: number; totalHours: number; completionRate: number;
}

const PREDEFINED_TEAMS = [
  "Dev Team","QA Team","Product Team","Production Support Team",
  "Project Management Team","Support Team","DevOps Team",
  "Sales Team","HR Team","Finance Team",
];
const COLORS = ["#3b82f6","#8b5cf6","#10b981","#f59e0b","#ef4444","#06b6d4","#ec4899","#84cc16","#f97316","#6366f1"];
const MEMBER_GRADIENTS = [
  "from-blue-400 to-blue-600","from-violet-400 to-violet-600","from-pink-400 to-pink-600",
  "from-emerald-400 to-emerald-600","from-orange-400 to-orange-600","from-cyan-400 to-cyan-600",
  "from-indigo-400 to-indigo-600","from-rose-400 to-rose-600","from-teal-400 to-teal-600","from-amber-400 to-amber-600",
];
const mg = (id: string) => MEMBER_GRADIENTS[id.charCodeAt(id.length - 1) % MEMBER_GRADIENTS.length];
const ini = (n: string) => n.split(" ").map(x => x[0]).join("").toUpperCase().slice(0, 2);

export function TeamsPage() {
  const { token, isAdmin } = useAuth();
  const [teams,         setTeams]         = useState<Team[]>([]);
  const [employees,     setEmployees]     = useState<any[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [saving,        setSaving]        = useState(false);
  const [open,          setOpen]          = useState(false);
  const [editing,       setEditing]       = useState<Team | null>(null);
  const [detail,        setDetail]        = useState<Team | null>(null);
  const [selColor,      setSelColor]      = useState(COLORS[0]);
  const [selLead,       setSelLead]       = useState("");
  const [nameMode,      setNameMode]      = useState<"predefined"|"custom">("predefined");
  const [selPredefined, setSelPredefined] = useState(PREDEFINED_TEAMS[0]);
  const [customName,    setCustomName]    = useState("");
  const [activeTab,     setActiveTab]     = useState<"teams"|"leads">("teams");
  const [selNewMember,  setSelNewMember]  = useState("none");
  const [addingMember,  setAddingMember]  = useState(false);

  // ── KEY FIX: useCallback + token in deps so load re-runs when token arrives
  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [t, e] = await Promise.all([
        apiFetch<Team[]>("/teams", token),
        isAdmin ? apiFetch<any[]>("/admin/employees", token) : Promise.resolve([]),
      ]);
      setTeams(t);
      setEmployees(e);
    } catch (err: any) {
      console.error("Teams load failed:", err.message);
    }
    setLoading(false);
  }, [token, isAdmin]);

  useEffect(() => { load(); }, [load]);

  // Keep detail panel in sync whenever teams list updates
  useEffect(() => {
    if (detail) {
      const fresh = teams.find(t => t._id === detail._id);
      if (fresh) setDetail(fresh);
    }
  }, [teams]);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const finalName = editing
      ? (fd.get("name") as string)
      : nameMode === "predefined" ? selPredefined : customName.trim();

    if (!finalName?.trim()) { alert("Team name is required."); return; }
    setSaving(true);
    const body = {
      name:        finalName.trim(),
      description: (fd.get("description") as string) || "",
      color:       selColor,
      lead:        selLead || undefined,
    };
    try {
      if (editing) {
        await apiFetch(`/teams/${editing._id}`, token!, { method: "PUT", body: JSON.stringify(body) });
      } else {
        await apiFetch("/teams", token!, { method: "POST", body: JSON.stringify(body) });
      }
      setOpen(false);
      setEditing(null);
      await load(); // always reload from server
    } catch (err: any) { alert(err.message); }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this team?")) return;
    try {
      await apiFetch(`/teams/${id}`, token!, { method: "DELETE" });
      if (detail?._id === id) setDetail(null);
      await load();
    } catch (err: any) { alert(err.message); }
  };

  const addMember = async (teamId: string, userId: string) => {
    if (!userId || userId === "none") return;
    setAddingMember(true);
    try {
      await apiFetch(`/teams/${teamId}/members`, token!, { method: "POST", body: JSON.stringify({ userId }) });
      setSelNewMember("none");
      await load();
    } catch (err: any) { alert(err.message); }
    setAddingMember(false);
  };

  const removeMember = async (teamId: string, userId: string) => {
    if (!confirm("Remove this member?")) return;
    try {
      await apiFetch(`/teams/${teamId}/members/${userId}`, token!, { method: "DELETE" });
      await load();
    } catch (err: any) { alert(err.message); }
  };

  const openNew = () => {
    setEditing(null); setSelColor(COLORS[0]); setSelLead("");
    setNameMode("predefined"); setSelPredefined(PREDEFINED_TEAMS[0]); setCustomName("");
    setOpen(true);
  };
  const openEdit = (t: Team) => {
    setEditing(t); setSelColor(t.color); setSelLead(t.lead?._id || "");
    setOpen(true);
  };

  const ranked = [...teams].sort((a, b) => b.completionRate - a.completionRate);
  const unassignedPredefined = PREDEFINED_TEAMS.filter(p => !teams.some(t => t.name === p));

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <Loader2 className="size-8 animate-spin text-blue-600" />
      <p className="text-slate-400 text-sm">Loading teams…</p>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teams</h1>
          <p className="text-slate-500 text-sm mt-1">Manage teams, leads, and members</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm">
            {[{key:"teams",label:"Teams"},{key:"leads",label:"Team Leads"}].map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key as any)}
                className={`px-3 py-1.5 font-medium transition-colors ${activeTab===tab.key?"bg-blue-600 text-white":"bg-white text-slate-600 hover:bg-slate-50"}`}>
                {tab.label}
              </button>
            ))}
          </div>
          {isAdmin && activeTab === "teams" && (
            <Button onClick={openNew} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="size-4 mr-2" />Add Team
            </Button>
          )}
        </div>
      </div>

      {/* TEAM LEADS TAB */}
      {activeTab === "leads" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {teams.filter(t => t.lead).map(team => (
            <Card key={team._id} className="border-slate-200 bg-white hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl flex items-center justify-center" style={{backgroundColor:team.color+"20"}}>
                    <Crown className="size-5" style={{color:team.color}}/>
                  </div>
                  <div>
                    <CardTitle className="text-base">{team.name}</CardTitle>
                    <p className="text-xs text-slate-400">Team Lead Portal</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {team.lead && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <div className={`size-9 rounded-full flex items-center justify-center text-sm font-bold text-white bg-gradient-to-br ${mg(team.lead._id)}`}>
                      {ini(team.lead.fullName)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{team.lead.fullName}</p>
                      <p className="text-xs text-slate-400">Team Lead</p>
                    </div>
                    <Badge className="ml-auto bg-blue-50 text-blue-700 text-xs">Lead</Badge>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[{l:"Members",v:team.members.length},{l:"Tasks",v:team.taskCount},{l:"Done",v:`${team.completionRate}%`}].map(s=>(
                    <div key={s.l} className="bg-slate-50 rounded-lg p-2">
                      <p className="font-bold text-slate-800">{s.v}</p>
                      <p className="text-xs text-slate-400">{s.l}</p>
                    </div>
                  ))}
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{width:`${team.completionRate}%`,backgroundColor:team.color}}/>
                </div>
              </CardContent>
            </Card>
          ))}
          {teams.filter(t=>t.lead).length===0 && (
            <div className="col-span-3 text-center py-16 text-slate-400">
              <Crown className="size-12 mx-auto mb-3 opacity-30"/>
              <p className="font-medium">No team leads assigned yet</p>
              <p className="text-sm mt-1">Edit a team to assign a lead from the Teams tab</p>
            </div>
          )}
        </div>
      )}

      {/* TEAMS TAB */}
      {activeTab === "teams" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {label:"Total Teams",  value:teams.length},
              {label:"Total Members",value:teams.reduce((s,t)=>s+t.members.length,0)},
              {label:"Total Tasks",  value:teams.reduce((s,t)=>s+t.taskCount,0)},
              {label:"Hours Logged", value:`${teams.reduce((s,t)=>s+t.totalHours,0)}h`},
            ].map(s=>(
              <Card key={s.label} className="border-slate-200 bg-white">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Predefined hint */}
          {isAdmin && unassignedPredefined.length > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800 flex items-start gap-2">
              <ShieldCheck className="size-4 mt-0.5 shrink-0 text-blue-600"/>
              <span>
                <strong>{unassignedPredefined.length}</strong> standard team{unassignedPredefined.length!==1?"s":""} not yet created:&nbsp;
                {unassignedPredefined.slice(0,3).join(", ")}{unassignedPredefined.length>3?` +${unassignedPredefined.length-3} more`:""}.
                Click <strong>Add Team</strong> to set them up.
              </span>
            </div>
          )}

          {/* Leaderboard */}
          {teams.length > 1 && (
            <Card className="border-slate-200 bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="size-4 text-yellow-500"/>Team Leaderboard
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {ranked.map((team,idx)=>(
                    <div key={team._id} className="flex items-center gap-3 cursor-pointer hover:opacity-80" onClick={()=>setDetail(team)}>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${idx===0?"bg-yellow-100 text-yellow-700":idx===1?"bg-slate-100 text-slate-600":idx===2?"bg-orange-100 text-orange-700":"bg-slate-50 text-slate-500"}`}>
                        {idx===0?"🥇":idx===1?"🥈":idx===2?"🥉":idx+1}
                      </div>
                      <div className="w-3 h-3 rounded-full shrink-0" style={{backgroundColor:team.color}}/>
                      <span className="text-sm font-semibold text-slate-900 w-32 truncate">{team.name}</span>
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{width:`${team.completionRate}%`,backgroundColor:team.color}}/>
                      </div>
                      <span className="text-sm font-bold text-slate-700 w-10 text-right">{team.completionRate}%</span>
                      <span className="text-xs text-slate-400 w-20 text-right hidden sm:block">{team.completedTasks}/{team.taskCount} tasks</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Team cards */}
          {teams.length === 0 ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="py-16 text-center text-slate-400">
                <Users className="size-12 mx-auto mb-3 opacity-30"/>
                <p className="font-medium">No teams yet</p>
                {isAdmin && (
                  <Button className="mt-4 bg-blue-600 hover:bg-blue-700" onClick={openNew}>
                    <Plus className="size-4 mr-2"/>Create First Team
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {teams.map(team=>(
                <Card key={team._id}
                  className="border-slate-200 bg-white hover:shadow-lg transition-all cursor-pointer hover:-translate-y-0.5 duration-200 overflow-hidden"
                  onClick={()=>setDetail(team)}>
                  <div className="h-1" style={{backgroundColor:team.color}}/>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{backgroundColor:team.color}}>
                          {ini(team.name)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <CardTitle className="text-base">{team.name}</CardTitle>
                            {team.isPredefined && <Badge className="text-[10px] bg-slate-100 text-slate-500 px-1.5">Standard</Badge>}
                          </div>
                          {team.lead && (
                            <div className="flex items-center gap-1 mt-0.5">
                              <Crown className="size-3 text-amber-500"/>
                              <span className="text-xs text-slate-400">{team.lead.fullName}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex gap-1" onClick={e=>e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="size-7" onClick={()=>openEdit(team)}>
                            <Edit className="size-3.5 text-slate-400"/>
                          </Button>
                          {!team.isPredefined && (
                            <Button variant="ghost" size="icon" className="size-7" onClick={()=>del(team._id)}>
                              <Trash2 className="size-3.5 text-red-400"/>
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                    {team.description && <p className="text-xs text-slate-400 line-clamp-2 mt-1">{team.description}</p>}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Colorful member avatars */}
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {team.members.slice(0,6).map((m,i)=>(
                          <div key={m._id} title={m.fullName}
                            className={`relative w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[11px] font-bold text-white bg-gradient-to-br ${mg(m._id)} hover:z-10 hover:scale-110 transition-transform`}
                            style={{zIndex:6-i}}>
                            {ini(m.fullName)}
                            {m.isOnline && <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-400 rounded-full border border-white"/>}
                          </div>
                        ))}
                        {team.members.length>6 && (
                          <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">
                            +{team.members.length-6}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">{team.members.length} member{team.members.length!==1?"s":""}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div><p className="font-semibold text-slate-700">{team.members.length}</p><p className="text-slate-400">Members</p></div>
                      <div><p className="font-semibold text-slate-700">{team.completedTasks}/{team.taskCount}</p><p className="text-slate-400">Tasks</p></div>
                      <div><p className="font-semibold text-slate-700">{team.totalHours}h</p><p className="text-slate-400">Logged</p></div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Progress</span><span className="font-semibold">{team.completionRate}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{width:`${team.completionRate}%`,backgroundColor:team.color}}/>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* TEAM DETAIL DIALOG */}
      <Dialog open={!!detail} onOpenChange={o=>!o&&setDetail(null)}>
        {detail && (
          <DialogContent className="max-w-lg bg-white max-h-[85vh] overflow-y-auto p-0">
            <div className="h-24 relative" style={{backgroundColor:detail.color}}>
              <div className="absolute inset-0 opacity-20" style={{backgroundImage:"radial-gradient(circle at 2px 2px, white 1px, transparent 0)",backgroundSize:"18px 18px"}}/>
              <div className="absolute bottom-4 left-5 flex items-end gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-white font-bold text-lg">
                  {ini(detail.name)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">{detail.name}</h2>
                  {detail.lead && (
                    <div className="flex items-center gap-1">
                      <Crown className="size-3 text-yellow-300"/>
                      <span className="text-xs text-white/80">{detail.lead.fullName}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                {[{l:"Members",v:detail.members.length},{l:"Tasks",v:`${detail.completedTasks}/${detail.taskCount}`},{l:"Done",v:`${detail.completionRate}%`}].map(s=>(
                  <div key={s.l} className="bg-slate-50 rounded-xl p-3">
                    <p className="text-lg font-bold text-slate-900">{s.v}</p>
                    <p className="text-xs text-slate-400">{s.l}</p>
                  </div>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Progress</span><span className="font-bold">{detail.completionRate}%</span></div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{width:`${detail.completionRate}%`,backgroundColor:detail.color}}/>
                </div>
              </div>
              {isAdmin && (
                <div className="flex gap-2">
                  <select
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                    value={selNewMember}
                    onChange={e=>setSelNewMember(e.target.value)}>
                    <option value="none">— Add a member —</option>
                    {employees
                      .filter(e=>!detail.members.some(m=>m._id===e._id)&&e._id!==detail.lead?._id)
                      .map(e=><option key={e._id} value={e._id}>{e.fullName}</option>)}
                  </select>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 px-4"
                    disabled={addingMember||!selNewMember||selNewMember==="none"}
                    onClick={()=>addMember(detail._id,selNewMember)}>
                    {addingMember?<Loader2 className="size-4 animate-spin"/>:<UserPlus className="size-4"/>}
                  </Button>
                </div>
              )}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Members ({detail.members.length})</p>
                {detail.members.map(m=>(
                  <div key={m._id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 hover:border-blue-200 transition-all group">
                    <div className={`relative w-10 h-10 rounded-xl bg-gradient-to-br ${mg(m._id)} flex items-center justify-center text-white text-xs font-bold shrink-0 group-hover:scale-105 transition-transform`}>
                      {ini(m.fullName)}
                      {m.isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white"/>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{m.fullName}</p>
                      <p className="text-xs text-slate-400 truncate">@{m.username}{m.jobTitle?` · ${m.jobTitle}`:m.department?` · ${m.department}`:""}</p>
                    </div>
                    <Badge className={`text-xs shrink-0 ${m.status==="ACTIVE"?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700"}`}>
                      {m.status}
                    </Badge>
                    {isAdmin && (
                      <Button variant="ghost" size="icon" className="size-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={()=>removeMember(detail._id,m._id)}>
                        <UserMinus className="size-3.5 text-red-400"/>
                      </Button>
                    )}
                  </div>
                ))}
                {detail.members.length===0&&(
                  <div className="py-8 text-center">
                    <Users className="size-8 mx-auto mb-2 text-slate-200"/>
                    <p className="text-sm text-slate-400">No members yet</p>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* CREATE / EDIT DIALOG */}
      <Dialog open={open} onOpenChange={o=>{setOpen(o);if(!o)setEditing(null);}}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>{editing?"Edit Team":"Add Team"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {editing ? (
              <div className="space-y-1.5">
                <Label>Team Name *</Label>
                <Input name="name" defaultValue={editing.name} required/>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Team Name *</Label>
                <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm mb-2">
                  {[{k:"predefined",l:"Standard Team"},{k:"custom",l:"Custom Team"}].map(m=>(
                    <button key={m.k} type="button" onClick={()=>setNameMode(m.k as any)}
                      className={`flex-1 py-1.5 font-medium transition-colors ${nameMode===m.k?"bg-blue-600 text-white":"bg-white text-slate-600 hover:bg-slate-50"}`}>
                      {m.l}
                    </button>
                  ))}
                </div>
                {nameMode==="predefined"?(
                  <Select value={selPredefined} onValueChange={setSelPredefined}>
                    <SelectTrigger><SelectValue placeholder="Select a standard team"/></SelectTrigger>
                    <SelectContent>
                      {PREDEFINED_TEAMS.map(t=>(
                        <SelectItem key={t} value={t} disabled={teams.some(ex=>ex.name===t)}>
                          {t}{teams.some(ex=>ex.name===t)?" (already exists)":""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ):(
                  <Input placeholder="Enter custom team name" value={customName}
                    onChange={e=>setCustomName(e.target.value)} required={nameMode==="custom"}/>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea name="description" defaultValue={editing?.description} rows={2}/>
            </div>
            <div className="space-y-1.5">
              <Label>Team Lead</Label>
              <Select value={selLead} onValueChange={setSelLead}>
                <SelectTrigger><SelectValue placeholder="No lead assigned"/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No lead</SelectItem>
                  {employees.map(e=>(
                    <SelectItem key={e._id} value={e._id}>{e.fullName}{e.role==="TEAM_LEAD"?" 👑":""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-400">Assigning a lead grants them Team Lead portal access.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map(c=>(
                  <button key={c} type="button" onClick={()=>setSelColor(c)}
                    className={`size-7 rounded-full border-2 transition-all ${selColor===c?"border-slate-800 scale-110 shadow":"border-transparent hover:scale-105"}`}
                    style={{backgroundColor:c}}/>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700" disabled={saving}>
                {saving&&<Loader2 className="size-4 animate-spin mr-2"/>}
                {editing?"Save Changes":"Create Team"}
              </Button>
              <Button type="button" variant="outline" onClick={()=>{setOpen(false);setEditing(null);}}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
