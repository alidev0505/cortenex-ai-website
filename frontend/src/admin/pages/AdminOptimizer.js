import React, { useEffect, useState, useCallback } from "react";
import { SlidersHorizontal, Play, CheckCircle2, AlertTriangle, XCircle, Download, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";

const STATIC_TARGETS = [
  { key: "home", label: "Homepage (/)" },
  { key: "services", label: "Services (/services)" },
  { key: "work", label: "Work / Portfolio (/work)" },
  { key: "about", label: "About (/about)" },
  { key: "contact", label: "Contact (/contact)" },
];

export default function AdminOptimizer() {
  const [projects, setProjects] = useState([]);
  const [selectedKey, setSelectedKey] = useState("home");
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);

  const loadMeta = useCallback(async () => {
    try {
      const [projRes, histRes] = await Promise.all([
        adminApi.listProjects({ limit: 100 }),
        adminApi.getOptimizerHistory(),
      ]);
      setProjects(projRes.projects || []);
      setHistory(histRes.audits || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const handleAnalyze = async () => {
    try {
      setRunning(true);
      const res = await adminApi.analyzePageOptimizer(selectedKey, true);
      setReport(res);
      toast.success(`Optimization audit complete (Score: ${res.overall_score}/100)`);
      loadMeta();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleExport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cortenex-optimizer-${report.page_key.replace(":", "-")}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const statusIcon = (st) => {
    if (st === "passed") return <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />;
    if (st === "warning") return <AlertTriangle size={15} className="text-amber-400 shrink-0" />;
    return <XCircle size={15} className="text-red-400 shrink-0" />;
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-[#00F2FE]" />
          <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
            Unified Audit Engine
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Unified Page Optimizer (SEO · GEO · AEO · SXO · CRO)
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Advisory multi-pillar audit. Every recommendation requires explicit administrator review and approval.
        </p>
      </div>

      {/* Advisory Guardrail */}
      <div className="rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/5 p-3.5 flex items-center gap-2.5 text-xs text-slate-300">
        <ShieldAlert size={16} className="text-[#00F2FE] shrink-0" />
        <span>Advisory mode only: this tool never modifies public website content automatically.</span>
      </div>

      {/* Selector */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <select
          value={selectedKey}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="flex-1 rounded-xl border border-white/15 bg-[#03060C] px-4 py-2.5 text-sm text-white"
        >
          <optgroup label="Core Website Pages">
            {STATIC_TARGETS.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </optgroup>
          {projects.length > 0 && (
            <optgroup label="Portfolio Case Studies">
              {projects.map((p) => (
                <option key={p.id} value={`project:${p.slug}`}>
                  Case Study: {p.title} ({p.status})
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <button
          onClick={handleAnalyze}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
        >
          {running ? <RefreshCw size={15} className="animate-spin" /> : <Play size={15} />}
          <span>{running ? "Analyzing..." : "Run Unified Audit"}</span>
        </button>

        {report && (
          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-mono2 text-white hover:bg-white/[0.08]"
          >
            <Download size={14} /> Export Report
          </button>
        )}
      </div>

      {/* Report Output */}
      {report && (
        <div className="space-y-6">
          {/* Scorecards */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#00F2FE]/40 bg-[#00F2FE]/10 p-4 text-center">
              <div className="text-[10px] font-mono2 uppercase text-[#00F2FE]">Overall</div>
              <div className="text-3xl font-extrabold text-white mt-1">{report.overall_score}</div>
            </div>
            {Object.entries(report.category_scores || {}).map(([cat, sc]) => (
              <div key={cat} className="rounded-2xl border border-white/10 bg-[#080E1A] p-4 text-center">
                <div className="text-[10px] font-mono2 uppercase text-slate-400">{cat}</div>
                <div className="text-2xl font-bold text-white mt-1">{sc}%</div>
              </div>
            ))}
          </div>

          {/* Detailed Recommendations */}
          <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] divide-y divide-white/[0.06]">
            {(report.checks || []).map((c, idx) => (
              <div key={idx} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {statusIcon(c.status)}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono2 text-[#00F2FE]">{c.category}</span>
                      <span className="text-sm font-semibold text-white">{c.problem}</span>
                    </div>
                    <p className="text-xs text-slate-400">{c.why_it_matters}</p>
                    <p className="text-xs text-slate-200">
                      <span className="text-[#00F2FE] font-mono2">Fix:</span> {c.recommended_fix}
                    </p>
                  </div>
                </div>
                <div className="flex sm:flex-col items-end gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded border border-white/15 text-[10px] font-mono2 text-slate-300">
                    {c.priority}
                  </span>
                  <span className="text-[10px] font-mono2 text-slate-500">
                    {c.can_automate ? "Assistable (Needs Approval)" : "Manual Review"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#080E1A] p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Saved Audit History</h2>
          <div className="divide-y divide-white/[0.05] text-xs">
            {history.slice(0, 10).map((h) => (
              <div
                key={h.id}
                onClick={() => setReport(h)}
                className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-white/[0.02] px-2 rounded"
              >
                <span className="text-white font-medium">{h.page_label}</span>
                <span className="font-mono2 text-[#00F2FE]">{h.overall_score}/100</span>
                <span className="font-mono2 text-slate-500">{(h.created_at || "").replace("T", " ").slice(0, 16)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

