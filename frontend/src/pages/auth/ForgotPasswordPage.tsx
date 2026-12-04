import { useState } from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
    const data = await res.json();
    setMessage(data.message);
    setStep("reset");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: token.trim(), new_password: newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.detail || "Reset failed");
      return;
    }
    setMessage(data.message);
    setStep("done");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040814] px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-line bg-[#070f22]/90 p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Shield className="h-5 w-5 text-cyan" />
          <span className="text-sm font-bold tracking-widest text-ink">CYBERKILL</span>
        </div>

        <h1 className="mt-4 text-xl font-bold text-ink">RESET YOUR PASSWORD</h1>
        <p className="mt-1 text-xs text-muted">
          Enter your registered email address to receive password reset instructions.
        </p>

        {message && <div className="mt-4 rounded-lg border border-cyan/30 bg-cyan/10 p-3 text-xs text-cyan">{message}</div>}
        {error && <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}

        {step === "request" && (
          <form onSubmit={handleRequest} className="mt-5 space-y-4 text-xs">
            <div>
              <label className="block text-muted">Registered Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <button type="submit" className="w-full rounded-lg bg-cyan px-4 py-2.5 font-semibold text-slate-950">
              Send Reset Instructions
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="mt-5 space-y-4 text-xs">
            <div>
              <label className="block text-muted">Reset Token</label>
              <input value={token} onChange={(e) => setToken(e.target.value)} required className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <div>
              <label className="block text-muted">New Password</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink" />
            </div>
            <button type="submit" className="w-full rounded-lg bg-cyan px-4 py-2.5 font-semibold text-slate-950">
              Update Password
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-muted">
          <Link to="/login" className="text-cyan hover:underline">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
