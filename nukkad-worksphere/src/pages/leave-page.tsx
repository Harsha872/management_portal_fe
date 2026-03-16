import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge }    from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, CheckCircle, XCircle, Calendar, Clock, Loader2,
  ChevronLeft, ChevronRight, User, MessageSquare,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

interface Leave {
  _id: string; leaveType: string; fromDate: string; toDate: string; days: number;
  reason: string; status: "Pending"|"Approved"|"Rejected";
  reviewNote?: string;
  employee: { _id:string; fullName:string; username:string; department?:string };
  reviewedBy?: { fullName:string }; createdAt: string;
}

const STA: Record<string,string> = {
  Pending:  "bg-amber-50 text-amber-700 border border-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Rejected: "bg-red-50 text-red-700 border border-red-200",
};
const CAL_COLOR: Record<string,string> = {
  Approved: "bg-emerald-100 text-emerald-800",
  Pending:  "bg-amber-100 text-amber-800",
  Rejected: "bg-red-100 text-red-800",
};

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export function LeavePage() {
  const { token, isAdmin } = useAuth();
  const [leaves,   setLeaves]   = useState<Leave[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewing, setReviewing] = useState<Leave|null>(null);
  const [reviewAction, setReviewAction] = useState<"Approved"|"Rejected">("Approved");
  const [reviewNote, setReviewNote] = useState("");
  const [tab,       setTab]     = useState("calendar");
  const [filterTab, setFilter]  = useState("all");
  const [calYear,  setCalYear]  = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());

  const load = async () => {
    setLoading(true);
    try { setLeaves(await apiFetch<Leave[]>("/leaves", token!)); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [token]);

  const apply = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true);
    const fd   = new FormData(e.currentTarget);
    const from = fd.get("from") as string;
    const to   = fd.get("to")   as string;
    const days = Math.max(1, Math.ceil((new Date(to).getTime()-new Date(from).getTime())/86400000)+1);
    try {
      const c = await apiFetch<Leave>("/leaves", token!, {
        method:"POST",
        body: JSON.stringify({ leaveType:fd.get("leaveType"), fromDate:from, toDate:to, days, reason:fd.get("reason") }),
      });
      setLeaves(p => [c,...p]); setApplyOpen(false);
      (e.target as HTMLFormElement).reset();
    } catch (e:any) { alert(e.message); }
    setSaving(false);
  };

  const openReview = (leave: Leave, action: "Approved"|"Rejected") => {
    setReviewing(leave); setReviewAction(action); setReviewNote(""); setReviewOpen(true);
  };

  const submitReview = async () => {
    if (!reviewing) return; setSaving(true);
    try {
      const u = await apiFetch<Leave>(`/leaves/${reviewing._id}/review`, token!, {
        method:"PUT", body: JSON.stringify({ status: reviewAction, reviewNote }),
      });
      setLeaves(p => p.map(l => l._id===reviewing._id ? u : l));
      setReviewOpen(false); setReviewing(null);
    } catch (e:any) { alert(e.message); }
    setSaving(false);
  };

  const withdraw = async (id: string) => {
    if (!confirm("Withdraw this leave request?")) return;
    try {
      await apiFetch(`/leaves/${id}`, token!, { method:"DELETE" });
      setLeaves(p => p.filter(l => l._id!==id));
    } catch (e:any) { alert(e.message); }
  };

  const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});

  const filtered  = filterTab==="all" ? leaves : leaves.filter(l=>l.status===filterTab);
  const approved  = leaves.filter(l=>l.status==="Approved");
  const usedDays  = approved.reduce((s,l)=>s+l.days,0);
  const totalAllowed = 20;

  const prevMonth = () => { if(calMonth===0){setCalMonth(11);setCalYear(y=>y-1);}else setCalMonth(m=>m-1); };
  const nextMonth = () => { if(calMonth===11){setCalMonth(0);setCalYear(y=>y+1);}else setCalMonth(m=>m+1); };

  const leavesInMonth = leaves.filter(l => {
    const from = new Date(l.fromDate); const to = new Date(l.toDate);
    const mStart = new Date(calYear,calMonth,1); const mEnd = new Date(calYear,calMonth+1,0);
    return from<=mEnd && to>=mStart;
  });
  const dayLeaveMap: Record<number,Leave[]> = {};
  leavesInMonth.forEach(leave => {
    const from = new Date(leave.fromDate); const to = new Date(leave.toDate);
    for (let d = new Date(from); d <= to; d.setDate(d.getDate()+1)) {
      if (d.getFullYear()===calYear && d.getMonth()===calMonth) {
        const day = d.getDate();
        if (!dayLeaveMap[day]) dayLeaveMap[day] = [];
        dayLeaveMap[day].push(leave);
      }
    }
  });
  const firstDay    = new Date(calYear,calMonth,1).getDay();
  const daysInMonth = new Date(calYear,calMonth+1,0).getDate();
  const today       = new Date();

  if (loading) return <div className="flex justify-center h-64 items-center"><Loader2 className="size-8 animate-spin text-blue-600"/></div>;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leave Management</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isAdmin ? "Review and manage all leave requests" : "Apply and track your leave"}
          </p>
        </div>
        {!isAdmin && (
          <Button onClick={() => setApplyOpen(true)} className="bg-blue-600 hover:bg-blue-700 shadow-sm">
            <Plus className="size-4 mr-2"/>Apply Leave
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {!isAdmin ? ([
          { label:"Total Allowed", value:totalAllowed,                     color:"text-slate-900" },
          { label:"Days Used",     value:usedDays,                         color:"text-orange-600" },
          { label:"Remaining",     value:Math.max(0,totalAllowed-usedDays),color:"text-emerald-600" },
        ]) : ([
          { label:"Pending",  value:leaves.filter(l=>l.status==="Pending").length,  color:"text-amber-600" },
          { label:"Approved", value:leaves.filter(l=>l.status==="Approved").length, color:"text-emerald-600" },
          { label:"Rejected", value:leaves.filter(l=>l.status==="Rejected").length, color:"text-red-600" },
        ]).map(s => (
          <Card key={s.label} className="border-slate-200 bg-white">
            <CardContent className="p-4 text-center">
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* View tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-white border border-slate-200 shadow-sm">
          <TabsTrigger value="calendar" className="flex items-center gap-1.5 text-sm">
            <Calendar className="size-3.5"/>Calendar
          </TabsTrigger>
          <TabsTrigger value="list" className="text-sm">List View</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* ── CALENDAR VIEW ─────────────────────────────────────────────── */}
      {tab==="calendar" && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold text-slate-900">
                {MONTHS[calMonth]} {calYear}
              </CardTitle>
              <div className="flex gap-1.5">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={prevMonth}>
                  <ChevronLeft className="size-4"/>
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={nextMonth}>
                  <ChevronRight className="size-4"/>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {/* Day headers */}
            <div className="grid grid-cols-7 mb-1">
              {DAYS.map(d => (
                <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2">{d}</div>
              ))}
            </div>
            {/* Grid */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({length:firstDay}).map((_,i) => <div key={`e-${i}`} className="h-20"/>)}
              {Array.from({length:daysInMonth}).map((_,i) => {
                const day = i+1;
                const isToday = today.getDate()===day&&today.getMonth()===calMonth&&today.getFullYear()===calYear;
                const dayLeaves = dayLeaveMap[day]||[];
                return (
                  <div key={day} className={`h-20 rounded-xl border p-1.5 transition-colors ${
                    isToday ? "border-blue-400 bg-blue-50" :
                    dayLeaves.length>0 ? "border-emerald-200 bg-emerald-50/30" :
                    "border-slate-100 hover:border-slate-200 bg-white"
                  }`}>
                    <p className={`text-xs font-bold mb-1 ${isToday?"text-blue-600":"text-slate-600"}`}>{day}</p>
                    <div className="space-y-0.5">
                      {dayLeaves.slice(0,2).map(l => (
                        <div key={l._id}
                          className={`text-xs truncate px-1 py-0.5 rounded font-medium ${CAL_COLOR[l.status]}`}
                          title={`${l.employee.fullName} – ${l.leaveType} (${l.status})`}>
                          <span className="flex items-center gap-1">
                            <User className="size-2.5 shrink-0"/>
                            {isAdmin ? l.employee.fullName.split(" ")[0] : l.leaveType}
                          </span>
                        </div>
                      ))}
                      {dayLeaves.length>2 && (
                        <p className="text-xs text-slate-400 px-1">+{dayLeaves.length-2} more</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
              {["Approved","Pending","Rejected"].map(s => (
                <span key={s} className="flex items-center gap-1.5">
                  <div className={`w-3 h-3 rounded ${
                    s==="Approved"?"bg-emerald-400":s==="Pending"?"bg-amber-400":"bg-red-400"
                  }`}/>
                  {s}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── LIST VIEW ─────────────────────────────────────────────────── */}
      {tab==="list" && (
        <>
          <Tabs value={filterTab} onValueChange={setFilter}>
            <TabsList className="bg-white border border-slate-200">
              <TabsTrigger value="all">All ({leaves.length})</TabsTrigger>
              <TabsTrigger value="Pending">Pending ({leaves.filter(l=>l.status==="Pending").length})</TabsTrigger>
              <TabsTrigger value="Approved">Approved</TabsTrigger>
              <TabsTrigger value="Rejected">Rejected</TabsTrigger>
            </TabsList>
          </Tabs>

          {filtered.length===0 ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="py-16 text-center text-slate-400">
                <Calendar className="size-10 mx-auto mb-2 opacity-20"/>
                <p>No leave requests found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filtered.map(leave => (
                <Card key={leave._id} className="border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">

                        {/* Top row */}
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          {isAdmin && (
                            <div className="flex items-center gap-2">
                              <Avatar className="size-7">
                                <AvatarFallback className="bg-blue-600 text-white text-xs font-bold">
                                  {(leave.employee.fullName||"?").split(" ").map(x=>x[0]).join("").slice(0,2)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-semibold text-slate-900 text-sm">{leave.employee.fullName}</span>
                              <span className="text-slate-300">·</span>
                            </div>
                          )}
                          <span className="font-semibold text-slate-900 text-sm">
                            {leave.leaveType}
                          </span>
                          <Badge className={`text-xs ${STA[leave.status]}`}>{leave.status}</Badge>
                        </div>

                        {/* Reason */}
                        <div className="flex items-start gap-2 mb-2 bg-slate-50 rounded-lg p-2.5">
                          <MessageSquare className="size-3.5 text-slate-400 mt-0.5 shrink-0"/>
                          <p className="text-sm text-slate-600 italic">"{leave.reason}"</p>
                        </div>

                        {/* Review note */}
                        {leave.reviewNote && (
                          <div className={`flex items-start gap-2 mb-2 rounded-lg p-2.5 ${
                            leave.status==="Approved" ? "bg-emerald-50" : "bg-red-50"
                          }`}>
                            <MessageSquare className={`size-3.5 mt-0.5 shrink-0 ${
                              leave.status==="Approved" ? "text-emerald-500" : "text-red-500"
                            }`}/>
                            <p className={`text-sm italic ${
                              leave.status==="Approved" ? "text-emerald-700" : "text-red-700"
                            }`}>Admin note: "{leave.reviewNote}"</p>
                          </div>
                        )}

                        {/* Meta */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3"/>
                            {fmt(leave.fromDate)} — {fmt(leave.toDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3"/>{leave.days} day{leave.days!==1?"s":""}
                          </span>
                          {leave.reviewedBy && (
                            <span>{leave.status} by {leave.reviewedBy.fullName}</span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="shrink-0 flex flex-col gap-2">
                        {isAdmin && leave.status==="Pending" && (
                          <>
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-8 shadow-sm"
                              onClick={() => openReview(leave,"Approved")}>
                              <CheckCircle className="size-3.5 mr-1"/>Approve
                            </Button>
                            <Button size="sm" variant="outline"
                              className="h-8 text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => openReview(leave,"Rejected")}>
                              <XCircle className="size-3.5 mr-1"/>Reject
                            </Button>
                          </>
                        )}
                        {!isAdmin && leave.status==="Pending" && (
                          <Button size="sm" variant="outline"
                            className="h-8 text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => withdraw(leave._id)}>
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Apply Dialog */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Apply for Leave</DialogTitle>
          </DialogHeader>
          <form onSubmit={apply} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Leave Type</Label>
              <Select name="leaveType" defaultValue="Vacation">
                <SelectTrigger className="bg-white"><SelectValue/></SelectTrigger>
                <SelectContent className="bg-white">
                  {["Sick Leave","Vacation","Personal","Maternity/Paternity","Other"].map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-sm font-medium">From *</Label><Input name="from" type="date" required className="bg-white"/></div>
              <div className="space-y-1.5"><Label className="text-sm font-medium">To *</Label><Input name="to" type="date" required className="bg-white"/></div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Reason *</Label>
              <Textarea name="reason" rows={3} required placeholder="Please describe your reason..." className="bg-white resize-none"/>
            </div>
            <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2">
              You have <span className="font-semibold text-emerald-600">{Math.max(0,totalAllowed-usedDays)} days</span> remaining this year.
            </p>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-sm" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2"/>}Submit Request
              </Button>
              <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Dialog (Admin) */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className={`text-lg font-bold ${reviewAction==="Approved"?"text-emerald-700":"text-red-700"}`}>
              {reviewAction==="Approved" ? "✅ Approve Leave" : "❌ Reject Leave"}
            </DialogTitle>
          </DialogHeader>
          {reviewing && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="bg-slate-50 rounded-xl p-3 space-y-1">
                <p className="font-semibold text-slate-900 text-sm">{reviewing.employee.fullName}</p>
                <p className="text-xs text-slate-500">{reviewing.leaveType} · {reviewing.days} day{reviewing.days!==1?"s":""}</p>
                <p className="text-xs text-slate-500">{fmt(reviewing.fromDate)} — {fmt(reviewing.toDate)}</p>
                <p className="text-xs italic text-slate-600 mt-1">"{reviewing.reason}"</p>
              </div>
              {/* Note */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">
                  {reviewAction==="Approved" ? "Approval note (optional)" : "Rejection reason *"}
                </Label>
                <Textarea
                  value={reviewNote}
                  onChange={e => setReviewNote(e.target.value)}
                  rows={3}
                  placeholder={reviewAction==="Approved"
                    ? "e.g. Enjoy your leave!"
                    : "e.g. We are short-staffed during this period..."}
                  className="bg-white resize-none"
                  required={reviewAction==="Rejected"}
                />
              </div>
              <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2">
                A notification with this note will be sent to the employee immediately.
              </p>
              <div className="flex gap-2">
                <Button
                  className={`flex-1 shadow-sm ${reviewAction==="Approved"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"}`}
                  onClick={submitReview} disabled={saving}>
                  {saving && <Loader2 className="size-4 animate-spin mr-2"/>}
                  {reviewAction==="Approved" ? "Confirm Approval" : "Confirm Rejection"}
                </Button>
                <Button variant="outline" onClick={() => setReviewOpen(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
