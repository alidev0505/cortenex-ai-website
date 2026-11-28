import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Lock, User, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext";
import Logo from "@/components/Logo";
import SEO from "@/components/SEO";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, isAuthenticated } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/admin";

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }

    try {
      setError("");
      setSubmitting(true);
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid credentials. Please verify and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Dev-only helper removed for production security

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#03060C] px-4 py-12 relative overflow-hidden text-slate-100">
      <SEO title="Admin Login — Cortenex AI" robots="noindex, nofollow" />
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(46,155,255,0.12),transparent_65%)]" />

      <div className="relative w-full max-w-md">
        {/* Glow card wrapper */}
        <div className="rounded-3xl border border-[#2E9BFF]/30 bg-[#080E1A]/95 p-8 sm:p-10 backdrop-blur-2xl shadow-[0_20px_70px_rgba(3,6,12,0.95)]">
          {/* Logo & Header */}
          <div className="text-center">
            <div className="inline-flex justify-center mb-4">
              <Logo className="h-9 w-auto" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#00F2FE]/30 bg-[#00F2FE]/10 mb-2">
              <ShieldCheck size={13} className="text-[#00F2FE]" />
              <span className="font-mono2 text-[10px] uppercase tracking-widest text-[#00F2FE]">
                Administrator Portal
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white mt-2">
              Sign in to Cortenex CMS
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Secure dashboard to manage your agency work and assets.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <User size={16} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-[#2E9BFF]/25 bg-[#03060C] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none focus:ring-1 focus:ring-[#00F2FE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock size={16} />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl border border-[#2E9BFF]/25 bg-[#03060C] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none focus:ring-1 focus:ring-[#00F2FE]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] py-3 text-sm font-semibold text-black transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 shadow-[0_0_20px_rgba(46,155,255,0.4)]"
            >
              {submitting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Credentials note — dev only, stripped in production build */}
          {process.env.NODE_ENV === "development" && (
            <div className="mt-6 pt-5 border-t border-[#2E9BFF]/15 text-center">
              <p className="font-mono2 text-[10px] text-slate-600">
                Development mode — use configured admin credentials.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

