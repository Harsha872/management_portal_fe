import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input }  from "@/components/ui/input";
import { Label }  from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { KeyRound, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { useAuth, API_URL } from "@/context/AuthContext";

interface Props { forced?: boolean; }

export function ChangePasswordPage({ forced = false }: Props) {
  const { token, user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const [ok,     setOk]     = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setSaving(true);
    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match"); setSaving(false); return;
    }
    if (form.newPassword.length < 6) {
      setError("Password must be at least 6 characters"); setSaving(false); return;
    }
    try {
      const res  = await fetch(`${API_URL}/auth/change-password`, {
        method:  "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message); setSaving(false); return; }
      setOk(true);
      // Clear the mustChangePassword flag in context
      updateUser({ mustChangePassword: false });
      setTimeout(() => {
        if (forced) {
          // Redirect to appropriate dashboard
          const role = user?.role;
          if (role === "ADMIN")     navigate("/admin",     { replace: true });
          else if (role === "TEAM_LEAD") navigate("/teamlead", { replace: true });
          else                      navigate("/employee",  { replace: true });
        }
      }, 1500);
    } catch { setError("Network error"); }
    setSaving(false);
  };

  return (
    <div className="max-w-md mx-auto mt-10 px-4">
      {forced && (
        <div className="mb-4 flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertTriangle className="size-5 text-amber-600 mt-0.5 shrink-0"/>
          <div>
            <p className="font-semibold text-amber-800">Password Change Required</p>
            <p className="text-sm text-amber-700 mt-0.5">
              Your account was created with a temporary password. Please set a new password to continue.
            </p>
          </div>
        </div>
      )}

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <KeyRound className="size-5 text-blue-600"/>
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900">
                {forced ? "Set Your Password" : "Change Password"}
              </CardTitle>
              <p className="text-sm text-slate-500 mt-0.5">
                {forced ? "Create a secure password for your account" : "Update your account password"}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {ok ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <div className="size-14 rounded-full bg-emerald-50 flex items-center justify-center">
                <ShieldCheck className="size-7 text-emerald-600"/>
              </div>
              <p className="font-semibold text-emerald-700 text-lg">Password updated!</p>
              <p className="text-sm text-slate-500">
                {forced ? "Redirecting to your dashboard…" : "Your password has been changed."}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">
                  {forced ? "Temporary Password (provided by admin)" : "Current Password"}
                </Label>
                <Input
                  id="currentPassword" name="currentPassword" type="password"
                  value={form.currentPassword} onChange={handleChange}
                  placeholder={forced ? "Enter the password given to you" : "Enter current password"}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword" name="newPassword" type="password"
                  value={form.newPassword} onChange={handleChange}
                  placeholder="Min. 6 characters" required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword" name="confirmPassword" type="password"
                  value={form.confirmPassword} onChange={handleChange}
                  placeholder="Repeat new password" required
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-lg">{error}</p>
              )}

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin mr-2"/>}
                {forced ? "Set Password & Continue" : "Update Password"}
              </Button>

              {!forced && (
                <Button type="button" variant="ghost" className="w-full" onClick={() => navigate(-1)}>
                  Cancel
                </Button>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
