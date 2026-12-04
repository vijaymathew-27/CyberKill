import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Shield } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!accepted) {
      setError("You must accept the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          full_name: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Registration failed");
        return;
      }
      setSuccess(true);
    } catch {
      setError("Unable to reach registration server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040814] px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-line bg-[#070f22]/90 p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Shield className="h-5 w-5 text-cyan" />
          <span className="text-sm font-bold tracking-widest text-ink">CYBERKILL</span>
        </div>

        <h1 className="mt-4 text-xl font-bold text-ink">CREATE YOUR CYBERKILL ACCOUNT</h1>
        <p className="mt-1 text-xs text-muted">Register an analyst account with email verification.</p>

        {success ? (
          <div className="mt-6 space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              ACCOUNT CREATED SUCCESSFULLY. PLEASE VERIFY YOUR EMAIL.
            </div>
            <Link to="/login" className="inline-block rounded-lg bg-cyan px-4 py-2 font-semibold text-slate-950">
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-rose-300">{error}</div>
            )}
            <div>
              <label className="block text-muted">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <div>
              <label className="block text-muted">Username</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <div>
              <label className="block text-muted">Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <div>
              <label className="block text-muted">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <div>
              <label className="block text-muted">Confirm Password</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <label className="flex items-start gap-2 text-muted">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5" />
              <span>I accept the CyberKill Terms of Service and Privacy Policy.</span>
            </label>
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-cyan px-4 py-2.5 font-semibold text-slate-950 hover:bg-cyan/90 disabled:opacity-50">
              {loading ? "Creating Account..." : "CREATE ACCOUNT"}
            </button>
            <p className="text-center text-muted">
              Already have an account? <Link to="/login" className="text-cyan hover:underline">Sign In</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
