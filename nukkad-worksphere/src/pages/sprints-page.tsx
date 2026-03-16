import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit, Trash2, Zap, CheckSquare, Calendar, Loader2, Package } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Sprint {
  _id: string; name: string; description: string;
  product: "Dino" | "Retail";
  type: "Feature" | "Bug Fix" | "Improvement";
  status: "Planning"|"Active"|"Completed";
  startDate?: string; endDate?: string;
  createdBy: { fullName: string };
  taskCount: number; completedTasks: number;
}

const STA: Record<string,string> = {
  Planning:  "bg-slate-100 text-slate-700",
  Active:    "bg-green-100 text-green-700",
  Completed: "bg-blue-100 text-blue-700",
};
const PRODUCT_COLOR: Record<string,string> = {
  Dino:   "bg-violet-100 text-violet-700",
  Retail: "bg-amber-100 text-amber-700",
};
const TYPE_COLOR: Record<string,string> = {
  Feature:     "bg-blue-50 text-blue-700",
  "Bug Fix":   "bg-red-50 text-red-700",
  Improvement: "bg-emerald-50 text-emerald-700",
};

export function SprintsPage() {
  const { token, isAdmin } = useAuth();
  const [sprints,         setSprints]         = useState<Sprint[]>([]);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState("");
  const [saving,          setSaving]          = useState(false);
  const [open,            setOpen]            = useState(false);
  const [editing,         setEditing]         = useState<Sprint | null>(null);
  const [filterProduct,   setFilterProduct]   = useState<string>("all");
  const [selProduct,      setSelProduct]      = useState<string>("Dino");
  const [selType,         setSelType]         = useState<string>("Feature");
  const [selStatus,       setSelStatus]       = useState<string>("Planning");

  const load = async () => {
    setLoading(true); setError("");
    try { setSprints(await apiFetch("/sprints", token!)); }
    catch (e: any) { setError(e.message); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true);
    const fd = new FormData(e.currentTarget);
    const body = {
      name:        fd.get("name"),
      description: fd.get("description") || "",
      product:     selProduct,
      type:        selType,
      status:      selStatus,
      startDate:   fd.get("startDate") || undefined,
      endDate:     fd.get("endDate")   || undefined,
    };
    try {
      if (editing) {
        const u = await apiFetch<Sprint>(`/sprints/${editing._id}`, token!, { method:"PUT", body:JSON.stringify(body) });
        setSprints(p => p.map(s => s._id === editing._id ? { ...u, taskCount:s.taskCount, completedTasks:s.completedTasks } : s));
      } else {
        const c = await apiFetch<Sprint>("/sprints", token!, { method:"POST", body:JSON.stringify(body) });
        setSprints(p => [{ ...c, taskCount:0, completedTasks:0 }, ...p]);
      }
      setOpen(false); setEditing(null);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this sprint and all its tasks?")) return;
    try {
      await apiFetch(`/sprints/${id}`, token!, { method:"DELETE" });
      setSprints(p => p.filter(s => s._id !== id));
    } catch (e: any) { alert(e.message); }
  };

  const openEdit = (s: Sprint) => {
    setEditing(s);
    setSelProduct(s.product || "Dino");
    setSelType(s.type || "Feature");
    setSelStatus(s.status || "Planning");
    setOpen(true);
  };
  const openNew = () => {
    setEditing(null); setSelProduct("Dino"); setSelType("Feature"); setSelStatus("Planning");
    setOpen(true);
  };

  const displayed = filterProduct === "all" ? sprints : sprints.filter(s => s.product === filterProduct);

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sprints</h1>
          <p className="text-slate-500 text-sm mt-1">
            Product iterations — Customer Issues are tracked via Tickets
          </p>
        </div>
        <div className="flex gap-2">
          {/* Product filter */}
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm">
            {["all","Dino","Retail"].map(p => (
              <button
                key={p}
                onClick={() => setFilterProduct(p)}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  filterProduct === p
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p === "all" ? "All" : p}
              </button>
            ))}
          </div>
          {isAdmin && (
            <Button onClick={openNew} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="size-4 mr-2" />New Sprint
            </Button>
          )}
        </div>
      </div>

      {/* Product summary counts */}
      <div className="flex gap-3 flex-wrap">
        {["Dino","Retail"].map(prod => {
          const ps = sprints.filter(s => s.product === prod);
          const active = ps.filter(s => s.status === "Active").length;
          return (
            <div key={prod} className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm">
              <Package className="size-4 text-slate-400"/>
              <span className="font-semibold text-slate-700">{prod}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500">{ps.length} sprints</span>
              {active > 0 && <Badge className="text-xs bg-green-100 text-green-700">{active} active</Badge>}
            </div>
          );
        })}
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>}

      {displayed.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-16 text-center">
            <Zap className="size-12 mx-auto mb-3 text-slate-300"/>
            <p className="font-semibold text-slate-700">No sprints {filterProduct !== "all" ? `for ${filterProduct}` : "yet"}</p>
            <p className="text-sm text-slate-400 mt-1">{isAdmin ? "Create your first sprint" : "No sprints created yet"}</p>
            {isAdmin && <Button className="mt-4 bg-blue-600 hover:bg-blue-700" onClick={openNew}><Plus className="size-4 mr-2"/>Create Sprint</Button>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map(s => {
            const pct = s.taskCount > 0 ? Math.round((s.completedTasks / s.taskCount) * 100) : 0;
            return (
              <Card key={s._id} className="border-slate-200 bg-white hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base text-slate-900 leading-snug">{s.name}</CardTitle>
                    {isAdmin && (
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="size-7" onClick={() => openEdit(s)}>
                          <Edit className="size-3.5 text-slate-400"/>
                        </Button>
                        <Button variant="ghost" size="icon" className="size-7" onClick={() => del(s._id)}>
                          <Trash2 className="size-3.5 text-red-400"/>
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge className={`text-xs ${STA[s.status]}`}>{s.status}</Badge>
                    <Badge className={`text-xs ${PRODUCT_COLOR[s.product] || "bg-slate-100 text-slate-600"}`}>
                      <Package className="size-3 mr-1"/>{s.product}
                    </Badge>
                    <Badge className={`text-xs ${TYPE_COLOR[s.type] || "bg-slate-100 text-slate-600"}`}>{s.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {s.description && <p className="text-sm text-slate-500">{s.description}</p>}
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                    {s.startDate && <span className="flex items-center gap-1"><Calendar className="size-3"/>{new Date(s.startDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span>}
                    {s.endDate   && <span className="flex items-center gap-1"><Calendar className="size-3"/>{new Date(s.endDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span>}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1"><CheckSquare className="size-3"/>{s.completedTasks}/{s.taskCount} tasks</span>
                      <span className="font-semibold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full transition-all" style={{width:`${pct}%`}}/>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">Created by {s.createdBy?.fullName}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={o => { setOpen(o); if(!o) setEditing(null); }}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Sprint" : "New Sprint"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input name="name" defaultValue={editing?.name} required/>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea name="description" defaultValue={editing?.description} rows={2}/>
            </div>

            {/* Product — the main addition */}
            <div className="space-y-1.5">
              <Label>Product *</Label>
              <Select value={selProduct} onValueChange={setSelProduct}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dino">🦕 Dino</SelectItem>
                  <SelectItem value="Retail">🛒 Retail</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-400">
                Note: Customer Issues are tracked as Tickets, not Sprints.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Sprint Type</Label>
              <Select value={selType} onValueChange={setSelType}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Feature">✨ Feature</SelectItem>
                  <SelectItem value="Bug Fix">🐛 Bug Fix</SelectItem>
                  <SelectItem value="Improvement">⚡ Improvement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={selStatus} onValueChange={setSelStatus}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input name="startDate" type="date" defaultValue={editing?.startDate?.slice(0,10)}/>
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input name="endDate" type="date" defaultValue={editing?.endDate?.slice(0,10)}/>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2"/>}{editing ? "Save" : "Create"}
              </Button>
              <Button type="button" variant="outline" onClick={() => { setOpen(false); setEditing(null); }}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
