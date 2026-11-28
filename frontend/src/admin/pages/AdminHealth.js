import React, { useEffect, useState, useCallback } from "react";
import { HeartPulse, Database, CheckCircle2, AlertTriangle, RefreshCw, Globe } from "lucide-react";
import { adminApi } from "../api";

export default function AdminHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getHealthDetails();
      setHealth(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <HeartPulse size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Diagnostics
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            System Health & Readiness
          </h1>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-2 text-xs font-mono2 text-[#00F2FE] hover:bg-[#2E9BFF]/20"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-sm text-red-300">
          {error}
        </div>
      ) : loading || !health ? (
        <div className="py-16 flex justify-center">
          <RefreshCw className="animate-spin text-[#2E9BFF]" size={24} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono2 uppercase text-slate-400">API Status</span>
              <CheckCircle2 size={18} className="text-emerald-400" />
            </div>
            <div className="text-xl font-display font-bold text-white uppercase">{health.status}</div>
            <div className="text-xs text-slate-400 font-mono2">{health.server_time}</div>
          </div>

          <div className="rounded-2xl border border-[#2E9BFF]/25 bg-[#080E1A] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono2 uppercase text-slate-400">Storage Engine</span>
              <Database size={18} className="text-[#00F2FE]" />
            </div>
            <div className="text-lg font-display font-bold text-white">{health.database_driver}</div>
            <div className="text-xs text-slate-400">
              Mode: <span className="text-white font-mono2 uppercase">{health.storage_mode}</span> · Pool Active: {health.postgres_pool_active ? "Yes" : "No (Local JSON)"}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#080E1A] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono2 uppercase text-slate-400">Published Content</span>
              <Globe size={18} className="text-[#00F2FE]" />
            </div>
            <div className="text-sm text-slate-300">
              Published Projects: <span className="font-bold text-white">{health.published_projects}</span>
            </div>
            <div className="text-sm text-slate-300">
              Published AEO FAQs: <span className="font-bold text-white">{health.published_faqs}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#080E1A] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono2 uppercase text-slate-400">Configuration Checks</span>
              {health.phone_mismatch_confirmed ? (
                <CheckCircle2 size={18} className="text-emerald-400" />
              ) : (
                <AlertTriangle size={18} className="text-amber-400" />
              )}
            </div>
            <div className="text-xs text-slate-300">
              PageSpeed API Key: <span className="font-mono2 text-white">{health.pagespeed_api_configured ? "Configured" : "Optional (Free quota)"}</span>
            </div>
            <div className="text-xs text-slate-300">
              Entity Phone Confirmed: <span className="font-mono2 text-white">{health.phone_mismatch_confirmed ? "Yes" : "Pending confirmation in GEO"}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

