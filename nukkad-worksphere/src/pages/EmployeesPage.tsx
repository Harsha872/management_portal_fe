import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button }   from "@/components/ui/button";
import { Badge }    from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
         AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Plus, Edit, Trash2, Key, UserCheck, UserX, Search,
  Users, Mail, Phone, Building2, Briefcase, MoreHorizontal,
} from "lucide-react";
import { useAuth, API_URL } from "@/context/AuthContext";

interface Employee {
  _id: string; fullName: string; username: string;
  email: string; phone: string; department: string;
  jobTitle: string; status: "ACTIVE"|"INACTIVE"; role: string; createdAt: string;
}

const DEPT_COLORS: Record<string,string> = {
  Engineering:  "bg-blue-50 text-blue-700 border-blue-200",
  Design:       "bg-violet-50 text-violet-700 border-violet-200",
  Marketing:    "bg-pink-50 text-pink-700 border-pink-200",
  Sales:        "bg-emerald-50 text-emerald-700 border-emerald-200",
  HR:           "bg-amber-50 text-amber-700 border-amber-200",
  Finance:      "bg-teal-50 text-teal-700 border-teal-200",
  Operations:   "bg-orange-50 text-orange-700 border-orange-200",
  General:      "bg-slate-50 text-slate-700 border-slate-200",
};
const deptColor = (d: string) => DEPT_COLORS[d] || "bg-slate-50 text-slate-600 border-slate-200";

const AVATAR_COLORS = [
  "from-blue-500 to-blue-600","from-violet-500 to-violet-600","from-emerald-500 to-emerald-600",
  "from-amber-500 to-amber-600","from-pink-500 to-pink-600","from-teal-500 to-teal-600",
];
const avatarColor = (name: string) => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
const ini = (n: string) => (n||"?").split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2);

export function EmployeesPage() {
  const { token } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [addOpen, setAddOpen]     = useState(false);
  const [editOpen, setEditOpen]   = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected, setSelected]   = useState<Employee|null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const headers = { "Content-Type":"application/json", Authorization:`Bearer ${token}` };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/employees`, { headers });
      const data = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch { setEmployees([]); }
    setLoading(false);
  };
  useEffect(() => { fetchEmployees(); }, []);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setFormError(""); setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch(`${API_URL}/admin/employees`, {
        method:"POST", headers,
        body: JSON.stringify({
          fullName: fd.get("fullName"), username: fd.get("username"),
          password: fd.get("password"), email: fd.get("email"),
          phone: fd.get("phone"), department: fd.get("department"), jobTitle: fd.get("jobTitle"),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.message); setSubmitting(false); return; }
      setAddOpen(false); fetchEmployees(); (e.target as HTMLFormElement).reset();
    } catch { setFormError("Network error"); }
    setSubmitting(false);
  };

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!selected) return;
    setFormError(""); setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch(`${API_URL}/admin/employees/${selected._id}`, {
        method:"PUT", headers,
        body: JSON.stringify({
          fullName: fd.get("fullName"), email: fd.get("email"),
          phone: fd.get("phone"), department: fd.get("department"),
          jobTitle: fd.get("jobTitle"), status: fd.get("status"),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.message); setSubmitting(false); return; }
      setEditOpen(false); fetchEmployees();
    } catch { setFormError("Network error"); }
    setSubmitting(false);
  };

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!selected) return;
    setFormError(""); setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const pw = fd.get("newPassword") as string;
    if (pw.length < 8) { setFormError("Minimum 8 characters"); setSubmitting(false); return; }
    try {
      const res = await fetch(`${API_URL}/admin/employees/${selected._id}/reset-password`, {
        method:"PUT", headers, body: JSON.stringify({ newPassword: pw }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.message); setSubmitting(false); return; }
      setResetOpen(false);
    } catch { setFormError("Network error"); }
    setSubmitting(false);
  };

  const handleToggle = async (emp: Employee) => {
    try {
      await fetch(`${API_URL}/admin/employees/${emp._id}/toggle-status`, { method:"PUT", headers });
      fetchEmployees();
    } catch {}
  };

  const handleDelete = async () => {
    if (!selected) return;
    try {
      await fetch(`${API_URL}/admin/employees/${selected._id}`, { method:"DELETE", headers });
      setDeleteOpen(false); fetchEmployees();
    } catch {}
  };

  const depts = Array.from(new Set(employees.map(e => e.department || "General").filter(Boolean)));

  const filtered = employees.filter(e => {
    const matchSearch =
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      e.username.toLowerCase().includes(search.toLowerCase()) ||
      (e.department||"").toLowerCase().includes(search.toLowerCase()) ||
      (e.jobTitle||"").toLowerCase().includes(search.toLowerCase());
    const matchDept = deptFilter==="all" || (e.department||"General")===deptFilter;
    return matchSearch && matchDept;
  });

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <p className="text-slate-500 text-sm mt-0.5">{employees.length} team members</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 shadow-sm" onClick={() => { setFormError(""); setAddOpen(true); }}>
          <Plus className="size-4 mr-2"/>Add Employee
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label:"Total",    value:employees.length,                                        color:"text-blue-600",    bg:"bg-blue-50"    },
          { label:"Active",   value:employees.filter(e=>e.status==="ACTIVE").length,         color:"text-emerald-600", bg:"bg-emerald-50" },
          { label:"Inactive", value:employees.filter(e=>e.status==="INACTIVE").length,       color:"text-slate-500",   bg:"bg-slate-50"   },
        ].map(s => (
          <Card key={s.label} className="border-slate-200 bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
                <p className={`text-2xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
              </div>
              <div className={`${s.bg} p-2.5 rounded-xl`}>
                <Users className={`size-5 ${s.color}`}/>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400"/>
              <Input value={search} onChange={e=>setSearch(e.target.value)}
                placeholder="Search by name, username, department…"
                className="pl-9 bg-white border-slate-200"/>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={()=>setDeptFilter("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  deptFilter==="all" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}>All</button>
              {depts.map(d => (
                <button key={d} onClick={()=>setDeptFilter(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    deptFilter===d ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}>{d}</button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employee Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({length:6}).map((_,i) => (
            <Card key={i} className="border-slate-200 bg-white animate-pulse">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100"/>
                  <div className="space-y-2 flex-1">
                    <div className="h-3 bg-slate-100 rounded w-3/4"/>
                    <div className="h-2 bg-slate-100 rounded w-1/2"/>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length===0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-16 text-center">
            <Users className="size-12 mx-auto mb-3 text-slate-200"/>
            <p className="text-slate-500 font-medium">
              {search ? `No employees match "${search}"` : "No employees yet"}
            </p>
            {!search && (
              <Button className="mt-4 bg-blue-600 hover:bg-blue-700" onClick={() => setAddOpen(true)}>
                <Plus className="size-4 mr-2"/>Add First Employee
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(emp => (
            <Card key={emp._id} className="border-slate-200 bg-white hover:shadow-md transition-all group">
              <CardContent className="p-5">
                {/* Avatar + Name */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-12">
                      <AvatarFallback className={`bg-gradient-to-br ${avatarColor(emp.fullName)} text-white font-bold text-sm`}>
                        {ini(emp.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-slate-900 text-sm leading-tight">{emp.fullName}</p>
                      <p className="text-xs text-slate-400 mt-0.5">@{emp.username}</p>
                    </div>
                  </div>
                  <Badge className={`text-xs shrink-0 ${
                    emp.status==="ACTIVE"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-500 border border-slate-200"
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${emp.status==="ACTIVE"?"bg-emerald-500":"bg-slate-400"}`}/>
                    {emp.status==="ACTIVE"?"Active":"Inactive"}
                  </Badge>
                </div>

                {/* Details */}
                <div className="space-y-2 mb-4">
                  {emp.jobTitle && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Briefcase className="size-3.5 text-slate-400 shrink-0"/>
                      <span className="truncate">{emp.jobTitle}</span>
                    </div>
                  )}
                  {emp.department && (
                    <div className="flex items-center gap-2 text-xs">
                      <Building2 className="size-3.5 text-slate-400 shrink-0"/>
                      <Badge className={`text-xs border ${deptColor(emp.department)}`}>{emp.department}</Badge>
                    </div>
                  )}
                  {emp.email && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Mail className="size-3.5 text-slate-400 shrink-0"/>
                      <span className="truncate">{emp.email}</span>
                    </div>
                  )}
                  {emp.phone && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Phone className="size-3.5 text-slate-400 shrink-0"/>
                      <span>{emp.phone}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <Button size="sm" variant="outline"
                    className="h-7 text-xs flex-1 border-slate-200 hover:border-blue-300 hover:text-blue-600"
                    onClick={() => { setSelected(emp); setFormError(""); setEditOpen(true); }}>
                    <Edit className="size-3 mr-1"/>Edit
                  </Button>
                  <Button size="sm" variant="outline"
                    className="h-7 text-xs border-slate-200 hover:border-slate-300"
                    onClick={() => { setSelected(emp); setFormError(""); setResetOpen(true); }}>
                    <Key className="size-3"/>
                  </Button>
                  <Button size="sm" variant="outline"
                    className={`h-7 text-xs border-slate-200 ${
                      emp.status==="ACTIVE" ? "hover:text-orange-600 hover:border-orange-300" : "hover:text-emerald-600 hover:border-emerald-300"
                    }`}
                    onClick={() => handleToggle(emp)}
                    title={emp.status==="ACTIVE"?"Disable account":"Enable account"}>
                    {emp.status==="ACTIVE" ? <UserX className="size-3"/> : <UserCheck className="size-3"/>}
                  </Button>
                  <Button size="sm" variant="outline"
                    className="h-7 text-xs border-slate-200 hover:text-red-600 hover:border-red-300"
                    onClick={() => { setSelected(emp); setDeleteOpen(true); }}>
                    <Trash2 className="size-3"/>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Add Employee Dialog ── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Add New Employee</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{formError}</div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input name="fullName" required placeholder="Jane Doe" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Username *</Label>
                <Input name="username" required placeholder="jane.doe" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Password *</Label>
                <Input name="password" type="password" required minLength={8} placeholder="Min 8 chars" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Email</Label>
                <Input name="email" type="email" placeholder="jane@company.com" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Phone</Label>
                <Input name="phone" placeholder="+91 98765 43210" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Department</Label>
                <Input name="department" placeholder="Engineering" className="bg-white"/>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Job Title</Label>
                <Input name="jobTitle" placeholder="Software Developer" className="bg-white"/>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-sm" disabled={submitting}>
                {submitting ? "Adding…" : "Add Employee"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Edit Employee</DialogTitle>
          </DialogHeader>
          {selected && (
            <form onSubmit={handleEdit} className="space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{formError}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-sm font-medium">Full Name</Label>
                  <Input name="fullName" defaultValue={selected.fullName} required className="bg-white"/>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Email</Label>
                  <Input name="email" type="email" defaultValue={selected.email} className="bg-white"/>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Phone</Label>
                  <Input name="phone" defaultValue={selected.phone} className="bg-white"/>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Department</Label>
                  <Input name="department" defaultValue={selected.department} className="bg-white"/>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Job Title</Label>
                  <Input name="jobTitle" defaultValue={selected.jobTitle} className="bg-white"/>
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-sm font-medium">Status</Label>
                  <Select name="status" defaultValue={selected.status}>
                    <SelectTrigger className="bg-white"><SelectValue/></SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-sm" disabled={submitting}>
                  {submitting ? "Saving…" : "Save Changes"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Reset Password Dialog ── */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Reset Password</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500">Set a new password for <strong>{selected?.fullName}</strong></p>
          {selected && (
            <form onSubmit={handleReset} className="space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{formError}</div>
              )}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">New Password</Label>
                <Input name="newPassword" type="password" placeholder="Min 8 characters" minLength={8} required className="bg-white"/>
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-sm" disabled={submitting}>
                  {submitting ? "Resetting…" : "Reset Password"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm ── */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Employee</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently delete <strong>{selected?.fullName}</strong>? This action cannot be undone and will remove all their data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
