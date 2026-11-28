import React, { useEffect, useState, useCallback } from "react";
import { Gauge, Play, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Save, Info } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";

export default function AdminSxo() {
  const [targetUrl, setTargetUrl] = useState("https://cortenexai.com");
  const [strategy, setStrategy] = useState("mobile");
  const [runningTech, setRunningTech] = useState(false);
  const [runningPsi, setRunningPsi] = useState(false);

  const [techAudit, setTechAudit] = useState(null);
  const [psiResult, setPsiResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [savingChecklist, setSavingChecklist] = useState(false);

  const load = useCallback(async () => {
    try {
      const [h, c] = await Promise.all([adminApi.getSxoHistory(), adminApi.getSxoChecklist()]);
      const audits = h.audits || [];
      setHistory(audits);
      const latestTech = audits.find((a) => a.audit_type === "technical");
      const latestPsi = audits.find((a) => a.audit_type === "pagespeed");
      if (latestTech) setTechAudit(latestTech);
      if (latestPsi) setPsiResult(latestPsi);
      setChecklist(c.items || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRunTech = async () => {
    try {
      setRunningTech(true);
      const res = await adminApi.runSxoAudit(targetUrl.trim() || null);
      setTechAudit(res);
      toast.success(`Technical audit completed (Score: ${res.score}/100)`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunningTech(false);
    }
  };

  const handleRunPsi = async () => {
    try {
      setRunningPsi(true);
      const res = await adminApi.runSxoPageSpeed(targetUrl.trim() || "https://cortenexai.com", strategy);
      setPsiResult(res);
      toast.success("PageSpeed Insights audit saved");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunningPsi(false);
    }
  };

  const handleSaveChecklist = async () => {
    try {
      setSavingChecklist(true);
      await adminApi.updateSxoChecklist(checklist);
      toast.success("UX checklist saved");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingChecklist(false);
    }
  };

  const statusIcon = (st) => {
    if (st === "passed") return <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />;
    if (st === "warning") return <AlertTriangle size={15} className="text-amber-400 shrink-0" />;
    return <XCircle size={15} className="text-red-400 shrink-0" />;
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <Gauge size={16} className="text-[#00F2FE]" />
          <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
            Search & Growth · SXO
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Search Experience Optimization
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          On-demand technical SEO checks, Google PageSpeed Insights (Core Web Vitals), and manual UX review.
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
        <div className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Target Public URL</label>
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Device</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3 py-2.5 text-sm text-white"
            >
              <option value="mobile">Mobile</option>
              <option value="desktop">Desktop</option>
            </select>
          </div>
          <div className="sm:col-span-4 flex flex-wrap gap-2">
            <button
              onClick={handleRunTech}
              disabled={runningTech}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-4 py-2.5 text-xs font-semibold text-black disabled:opacity-50"
            >
              {runningTech ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} Technical Audit
            </button>
            <button
              onClick={handleRunPsi}
              disabled={runningPsi}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2E9BFF]/40 bg-[#2E9BFF]/15 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {runningPsi ? <RefreshCw size={14} className="animate-spin" /> : <Gauge size={14} />} PageSpeed
            </button>
          </div>
        </div>
        <div className="flex items-start gap-2 text-xs text-slate-400">
          <Info size={14} className="text-[#00F2FE] shrink-0 mt-0.5" />
          <span>Google PageSpeed Insights works free without a key (or set <code className="text-white">PAGESPEED_API_KEY</code> in Render env vars for higher quota).</span>
        </div>
      </div>

      {/* PageSpeed Results */}
      {psiResult && (
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">
              PageSpeed Insights ({psiResult.strategy})
            </h2>
            <span className="text-xs font-mono2 text-slate-400">{(psiResult.created_at || "").slice(0, 19)}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Performance", psiResult.results?.performance],
              ["Accessibility", psiResult.results?.accessibility],
              ["Best Practices", psiResult.results?.best_practices],
              ["SEO", psiResult.results?.seo],
            ].map(([lbl, val]) => (
              <div key={lbl} className="rounded-xl border border-white/10 bg-[#03060C] p-4">
                <div className="text-xs font-mono2 text-slate-400">{lbl}</div>
                <div className="text-2xl font-bold text-[#00F2FE] mt-1">{val ?? "—"}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {[
              ["LCP", psiResult.results?.lcp],
              ["CLS", psiResult.results?.cls],
              ["INP", psiResult.results?.inp],
              ["FCP", psiResult.results?.fcp],
              ["TTFB", psiResult.results?.ttfb],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <div className="text-slate-500 font-mono2">{k}</div>
                <div className="text-white font-semibold mt-0.5">{v || "—"}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Technical SEO Audit */}
      {techAudit && (
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Technical Audit Report</h2>
            <span className="px-3 py-1 rounded-full bg-[#2E9BFF]/15 border border-[#2E9BFF]/35 text-xs font-mono2 text-[#00F2FE]">
              Score: {techAudit.score}/100
            </span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {(techAudit.results?.checks || []).map((c, idx) => (
              <div key={idx} className="py-3 flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  {statusIcon(c.status)}
                  <div>
                    <div className="text-sm font-medium text-white">{c.check}</div>
                    <div className="text-xs text-slate-400">{c.detail} — <span className="text-slate-300">{c.recommendation}</span></div>
                  </div>
                </div>
                <span className="text-[10px] font-mono2 uppercase px-2 py-0.5 rounded border border-white/10 text-slate-400 shrink-0">
                  {c.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual UX Checklist */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Manual UX & Accessibility Checklist</h2>
          <button
            onClick={handleSaveChecklist}
            disabled={savingChecklist}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-4 py-2 text-xs font-semibold text-black"
          >
            <Save size={14} /> {savingChecklist ? "Saving..." : "Save Checklist"}
          </button>
        </div>
        <div className="space-y-3">
          {checklist.map((item, idx) => (
            <div key={item.id} className="rounded-xl border border-white/10 bg-[#03060C] p-3.5 space-y-2">
              <label className="flex items-center gap-3 cursor-pointer text-sm text-white">
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={(e) => {
                    const copy = [...checklist];
                    copy[idx] = { ...item, completed: e.target.checked };
                    setChecklist(copy);
                  }}
                />
                <span className={item.completed ? "line-through text-slate-400" : ""}>{item.label}</span>
                <span className="ml-auto text-[10px] font-mono2 text-[#00F2FE]">{item.category}</span>
              </label>
              <input
                type="text"
                placeholder="Review notes..."
                value={item.notes || ""}
                onChange={(e) => {
                  const copy = [...checklist];
                  copy[idx] = { ...item, notes: e.target.value };
                  setChecklist(copy);
                }}
                className="w-full rounded-lg border border-white/10 bg-[#080E1A] px-3 py-1.5 text-xs text-slate-300"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Audit History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#080E1A] p-6">
          <h3 className="font-display text-sm font-bold text-white mb-3">Recent SXO Audits</h3>
          <div className="space-y-2 text-xs">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="flex items-center justify-between py-1.5 border-b border-white/[0.05]">
                <span className="font-mono2 text-[#00F2FE] uppercase">{h.audit_type} ({h.strategy})</span>
                <span className="text-slate-300 truncate max-w-xs">{h.target_url}</span>
                <span className="font-semibold text-white">{h.score}/100</span>
                <span className="font-mono2 text-slate-500">{(h.created_at || "").slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

