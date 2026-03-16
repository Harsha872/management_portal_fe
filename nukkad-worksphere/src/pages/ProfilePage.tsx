import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button }  from "@/components/ui/button";
import { Input }   from "@/components/ui/input";
import { Label }   from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge }   from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Edit, Save, X, LogOut, KeyRound, User, Building, Phone, Mail, MapPin, Calendar, Shield } from "lucide-react";
import { useAuth, API_URL } from "@/context/AuthContext";

export function ProfilePage() {
  const { user, token, updateUser, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");

  const initials = user?.fullName?.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2) || "U";
  const base     = isAdmin ? "/admin" : "/employee";

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    const fd = new FormData(e.currentTarget);
    try {
      const res  = await fetch(`${API_URL}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          fullName: fd.get("fullName"),
          email:    fd.get("email"),
          phone:    fd.get("phone"),
          address:  fd.get("address"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      updateUser(data);
      setEditing(false);
      setSuccess("Profile updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const infoRow = (icon: React.ReactNode, label: string, value: string | undefined) => (
    <div className="flex items-start gap-3 py-3">
      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm font-medium text-slate-900 mt-0.5">{value || "—"}</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900" style={{fontFamily:"'Syne',sans-serif"}}>My Profile</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your personal information and account settings</p>
        </div>
        <Button onClick={handleLogout}
          className="bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 border border-red-200" variant="outline">
          <LogOut className="size-4 mr-2"/> Sign Out
        </Button>
      </div>

      {success && (
        <div className="p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2">
          <span className="text-green-500">✓</span> {success}
        </div>
      )}

      {/* Profile hero card */}
      <Card className="border-slate-200 overflow-hidden">
        {/* Cover gradient */}
        <div className="h-24 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600"/>
        <CardContent className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10 mb-4">
            <div className="relative">
              <Avatar className="size-20 ring-4 ring-white shadow-lg">
                <AvatarFallback className="bg-blue-600 text-white text-2xl font-bold">{initials}</AvatarFallback>
              </Avatar>
              {/* 
                TO ADD YOUR OWN PROFILE PHOTO:
                Add <AvatarImage src={user?.avatarUrl} /> above AvatarFallback
                and add avatarUrl field to User model in backend
              */}
            </div>
            <div className="flex gap-2 mb-1">
              <Button variant="outline" size="sm" onClick={()=>navigate(`${base}/change-password`)}>
                <KeyRound className="size-4 mr-1.5"/> Change Password
              </Button>
              <Button variant={editing?"outline":"default"} size="sm"
                className={editing?"":"bg-blue-600 hover:bg-blue-700"}
                onClick={()=>{ setEditing(!editing); setError(""); }}>
                {editing ? <><X className="size-4 mr-1.5"/>Cancel</> : <><Edit className="size-4 mr-1.5"/>Edit Profile</>}
              </Button>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900" style={{fontFamily:"'Syne',sans-serif"}}>{user?.fullName}</h2>
            <p className="text-slate-500 text-sm mt-0.5">{user?.jobTitle || "Team Member"} {user?.department ? `· ${user.department}` : ""}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Badge className={isAdmin?"bg-violet-100 text-violet-700 border-violet-200 border":"bg-blue-100 text-blue-700 border-blue-200 border"}>
                <Shield className="size-3 mr-1"/>
                {isAdmin ? "Administrator" : "Employee"}
              </Badge>
              <Badge className="bg-green-100 text-green-700 border-green-200 border">● Active</Badge>
              {user?.department && <Badge variant="outline">{user.department}</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* View mode */}
        {!editing && (
          <>
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2" style={{fontFamily:"'Syne',sans-serif"}}>
                  <User className="size-4 text-blue-600"/> Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 divide-y divide-slate-100">
                {infoRow(<Mail className="size-4 text-slate-400"/>, "Email", user?.email)}
                {infoRow(<Phone className="size-4 text-slate-400"/>, "Phone", user?.phone)}
                {infoRow(<MapPin className="size-4 text-slate-400"/>, "Address", user?.address)}
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2" style={{fontFamily:"'Syne',sans-serif"}}>
                  <Building className="size-4 text-blue-600"/> Employment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 divide-y divide-slate-100">
                {infoRow(<User className="size-4 text-slate-400"/>, "Username", `@${user?.username}`)}
                {infoRow(<Building className="size-4 text-slate-400"/>, "Department", user?.department)}
                {infoRow(<Shield className="size-4 text-slate-400"/>, "Role", isAdmin ? "Administrator" : "Employee")}
                {infoRow(<Calendar className="size-4 text-slate-400"/>, "Joined", user?.joinDate ? new Date(user.joinDate).toLocaleDateString("en-IN", {day:"numeric",month:"long",year:"numeric"}) : undefined)}
              </CardContent>
            </Card>
          </>
        )}

        {/* Edit mode */}
        {editing && (
          <div className="lg:col-span-2">
            <Card className="border-slate-200">
              <CardHeader className="pb-4">
                <CardTitle className="text-base" style={{fontFamily:"'Syne',sans-serif"}}>Edit Personal Information</CardTitle>
                <p className="text-xs text-slate-400">Department, role, and username can only be changed by an admin.</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="space-y-4">
                  {error && <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Full Name *</Label>
                      <Input name="fullName" defaultValue={user?.fullName} required
                        className="focus:ring-2 focus:ring-blue-500"/>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Username (read-only)</Label>
                      <Input value={`@${user?.username}`} disabled className="bg-slate-50 text-slate-400"/>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email Address</Label>
                      <Input name="email" type="email" defaultValue={user?.email}
                        placeholder="you@company.com" className="focus:ring-2 focus:ring-blue-500"/>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Phone Number</Label>
                      <Input name="phone" defaultValue={user?.phone}
                        placeholder="+91 98765 43210" className="focus:ring-2 focus:ring-blue-500"/>
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Address</Label>
                      <Input name="address" defaultValue={user?.address}
                        placeholder="Your full address" className="focus:ring-2 focus:ring-blue-500"/>
                    </div>
                  </div>

                  <Separator/>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={()=>{setEditing(false);setError("");}}>
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={saving}>
                      <Save className="size-4 mr-2"/>
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-base" style={{fontFamily:"'Syne',sans-serif"}}>Account Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button variant="outline" className="justify-start gap-2 h-12"
              onClick={()=>navigate(`${base}/change-password`)}>
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <KeyRound className="size-4 text-blue-600"/>
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-900">Change Password</p>
                <p className="text-xs text-slate-400">Update your password</p>
              </div>
            </Button>

            <Button variant="outline" className="justify-start gap-2 h-12"
              onClick={()=>navigate(`${base}/settings`)}>
              <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
                <Shield className="size-4 text-purple-600"/>
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-900">Preferences</p>
                <p className="text-xs text-slate-400">Notifications & settings</p>
              </div>
            </Button>

            <Button variant="outline" onClick={handleLogout}
              className="justify-start gap-2 h-12 border-red-200 hover:bg-red-50 hover:border-red-300">
              <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                <LogOut className="size-4 text-red-500"/>
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-red-600">Sign Out</p>
                <p className="text-xs text-slate-400">Log out of your account</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
