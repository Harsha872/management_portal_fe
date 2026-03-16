import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth, API_URL } from "@/context/AuthContext";
import { Button }   from "@/components/ui/button";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

type Mode = "signin" | "signup";

export function AuthPage() {
  const [mode, setMode]       = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const { login }  = useAuth();
  const navigate   = useNavigate();

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true); setError("");
    const fd = new FormData(e.currentTarget);
    const result = await login(fd.get("username") as string, fd.get("password") as string);
    if (result.success) {
      // Use role from result directly — don't read localStorage (race condition)
      navigate(result.role === "ADMIN" ? "/admin" : "/employee", { replace: true });
    } else {
      setError(result.error || "Login failed");
    }
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true); setError("");
    const fd = new FormData(e.currentTarget);
    const password = fd.get("password") as string;
    const confirm  = fd.get("confirmPassword") as string;

    if (password !== confirm)  { setError("Passwords do not match"); setLoading(false); return; }
    if (password.length < 8)   { setError("Password must be at least 8 characters"); setLoading(false); return; }

    try {
      const res  = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fd.get("fullName"), username: fd.get("username"), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMode("signin"); setError("");
      alert("Account created! Please sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Left — branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12 bg-slate-900">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950" />
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "48px 48px" }} />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full blur-3xl opacity-20" style={{ background: "radial-gradient(circle, #3b82f6 0%, transparent 70%)" }} />
        <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full blur-3xl opacity-15" style={{ background: "radial-gradient(circle, #8b5cf6 0%, transparent 70%)" }} />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center text-white font-bold text-lg" style={{ fontFamily: "'Syne', sans-serif" }}>N</div>
          <span className="text-white font-semibold text-lg" style={{ fontFamily: "'Syne', sans-serif" }}>Nukkad Workforce OS</span>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h1 className="text-5xl font-bold text-white leading-tight mb-4" style={{ fontFamily: "'Syne', sans-serif" }}>
              Manage your<br /><span className="text-blue-400">team smarter.</span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-sm">
              Agile project management, sprint tracking, and workforce analytics — all in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {[["⚡", "Sprint Management"], ["⏱️", "Time Tracking"], ["📊", "Team Analytics"], ["🗓️", "Leave Management"]].map(([icon, label]) => (
              <div key={label} className="flex items-center gap-2 bg-white/5 rounded-xl p-3 border border-white/10">
                <span>{icon}</span>
                <span className="text-slate-300 text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-slate-600 text-sm">© 2026 Nukkad Workforce OS</p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold" style={{ fontFamily: "'Syne', sans-serif" }}>N</div>
            <span className="font-semibold text-slate-900" style={{ fontFamily: "'Syne', sans-serif" }}>Nukkad Workforce OS</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900" style={{ fontFamily: "'Syne', sans-serif" }}>
              {mode === "signin" ? "Welcome back" : "Create account"}
            </h2>
            <p className="text-slate-500 mt-2">{mode === "signin" ? "Sign in to your workspace" : "Join your team's workspace"}</p>
          </div>

          <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
            {(["signin", "signup"] as Mode[]).map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(""); }}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                {m === "signin" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          {error && <div className="mb-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>}

          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-6">
              {mode === "signin" ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="username">Username</Label>
                    <Input id="username" name="username" placeholder="Enter your username" className="h-11" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" name="password" type="password" placeholder="Enter your password" className="h-11" required />
                  </div>
                  <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium" disabled={loading}>
                    {loading ? "Signing in..." : "Sign In →"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" name="fullName" placeholder="Your full name" className="h-11" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="su-username">Username</Label>
                    <Input id="su-username" name="username" placeholder="Choose a username" className="h-11" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="su-password">Password</Label>
                    <Input id="su-password" name="password" type="password" placeholder="Min. 8 characters" className="h-11" minLength={8} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input id="confirmPassword" name="confirmPassword" type="password" placeholder="Repeat password" className="h-11" required />
                  </div>
                  <p className="text-xs text-slate-400">New accounts are created as Employee. Contact admin for admin access.</p>
                  <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium" disabled={loading}>
                    {loading ? "Creating..." : "Create Account →"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
