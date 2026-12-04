import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Shield } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: username.trim(),
          password,
          remember_me: rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Authentication failed");
        return;
      }
      navigate("/");
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040814] px-4 py-10 text-ink">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-line bg-[#070f22]/90 shadow-2xl backdrop-blur-md md:grid-cols-2">
        <div className="flex flex-col justify-between border-b border-line bg-gradient-to-br from-[#08132b] to-[#040814] p-8 md:border-r md:border-b-0">
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-cyan" />
            <span className="text-base font-bold tracking-widest text-ink">CYBERKILL</span>
          </div>
          <div className="my-8 space-y-3">
            <h1 className="text-2xl font-bold text-ink">WELCOME BACK</h1>
            <p className="text-xs leading-relaxed text-muted">
              Authenticate to access your CyberKill Intelligence Command Center.
            </p>
          </div>
          <p className="text-[11px] text-faint">
            Protected by HttpOnly session cookies, CSRF tokens, and brute-force lockout.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-8">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-muted">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink"
              placeholder="Enter your username"
            />
          </div>

          <div>
            <label className="block text-xs text-muted">Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 pr-9 text-xs text-ink"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-2.5 flex items-center text-muted hover:text-ink"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-muted">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-cyan hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan/90 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            {loading ? "Authenticating..." : "SECURE SIGN IN"}
          </button>

          <p className="text-center text-xs text-muted">
            New to CyberKill?{" "}
            <Link to="/register" className="text-cyan hover:underline">
              Create new account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
