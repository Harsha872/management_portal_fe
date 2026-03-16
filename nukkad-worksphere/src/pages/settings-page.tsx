import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button }    from "@/components/ui/button";
import { Input }     from "@/components/ui/input";
import { Label }     from "@/components/ui/label";
import { Switch }    from "@/components/ui/switch";
import { Badge }     from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, Clock, Shield, Save, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function SettingsPage() {
  const { user, isAdmin } = useAuth();
  const [saved, setSaved] = useState(false);

  // Preference state — persisted in localStorage (not fake data — real user preference storage)
  const getStoredBool = (key: string, def: boolean) => {
    const v = localStorage.getItem(`nw_pref_${key}`);
    return v === null ? def : v === "true";
  };
  const [emailNotif,   setEmailNotif]   = useState(() => getStoredBool("emailNotif", true));
  const [taskUpdates,  setTaskUpdates]  = useState(() => getStoredBool("taskUpdates", true));
  const [leaveUpdates, setLeaveUpdates] = useState(() => getStoredBool("leaveUpdates", true));
  const [weeklyDigest, setWeeklyDigest] = useState(() => getStoredBool("weeklyDigest", false));
  const [workStart,    setWorkStart]    = useState(() => localStorage.getItem("nw_pref_workStart") || "09:00");
  const [workEnd,      setWorkEnd]      = useState(() => localStorage.getItem("nw_pref_workEnd")   || "18:00");
  const [timezone,     setTimezone]     = useState(() => localStorage.getItem("nw_pref_tz") || "Asia/Kolkata");

  const save = () => {
    localStorage.setItem("nw_pref_emailNotif",   String(emailNotif));
    localStorage.setItem("nw_pref_taskUpdates",  String(taskUpdates));
    localStorage.setItem("nw_pref_leaveUpdates", String(leaveUpdates));
    localStorage.setItem("nw_pref_weeklyDigest", String(weeklyDigest));
    localStorage.setItem("nw_pref_workStart",    workStart);
    localStorage.setItem("nw_pref_workEnd",      workEnd);
    localStorage.setItem("nw_pref_tz",           timezone);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your account preferences</p>
      </div>

      {saved && (
        <div className="p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2">
          <CheckCircle className="size-4 text-green-500"/> Settings saved successfully
        </div>
      )}

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Bell className="size-4 text-blue-600"/>Notifications</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {[
            { label:"Email Notifications",   desc:"Receive email updates",                val:emailNotif,   set:setEmailNotif },
            { label:"Task Updates",          desc:"When tasks are assigned or updated",   val:taskUpdates,  set:setTaskUpdates },
            { label:"Leave Request Updates", desc:"Approvals and rejections",             val:leaveUpdates, set:setLeaveUpdates },
            { label:"Weekly Digest",         desc:"Summary email every Monday",           val:weeklyDigest, set:setWeeklyDigest },
          ].map(s => (
            <div key={s.label} className="flex items-center justify-between py-3.5">
              <div>
                <Label className="font-medium text-slate-900">{s.label}</Label>
                <p className="text-xs text-slate-500 mt-0.5">{s.desc}</p>
              </div>
              <Switch checked={s.val} onCheckedChange={s.set}/>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Clock className="size-4 text-blue-600"/>Working Hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Start Time</Label><Input type="time" value={workStart} onChange={e=>setWorkStart(e.target.value)}/></div>
            <div className="space-y-1.5"><Label>End Time</Label><Input type="time" value={workEnd} onChange={e=>setWorkEnd(e.target.value)}/></div>
          </div>
          <div className="space-y-1.5">
            <Label>Timezone</Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger className="w-64"><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="Asia/Kolkata">IST (UTC+5:30)</SelectItem>
                <SelectItem value="UTC">UTC</SelectItem>
                <SelectItem value="America/New_York">EST (UTC-5)</SelectItem>
                <SelectItem value="Europe/London">GMT (UTC+0)</SelectItem>
                <SelectItem value="Asia/Dubai">GST (UTC+4)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Shield className="size-4 text-blue-600"/>Account Info</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label:"Username",   value:`@${user?.username}` },
              { label:"Role",       value:isAdmin?"Administrator":"Employee" },
              { label:"Department", value:user?.department||"—" },
              { label:"Job Title",  value:user?.jobTitle||"—" },
            ].map(item => (
              <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">{item.label}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl mt-3">
            <p className="text-sm text-slate-600">Account Role</p>
            <Badge className={isAdmin?"bg-violet-100 text-violet-700":"bg-blue-100 text-blue-700"}>
              {isAdmin?"Admin":"Employee"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end pb-4">
        <Button onClick={save} className="bg-blue-600 hover:bg-blue-700">
          <Save className="size-4 mr-2"/>Save Settings
        </Button>
      </div>
    </div>
  );
}
