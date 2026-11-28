import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  FileEdit,
  Database,
  Plus,
  ArrowUpRight,
  Activity,
  Layers,
  Inbox,
  Mail,
  Sparkles,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { adminApi } from "../api";

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getOverview();
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load overview telemetry");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2E9BFF] border-t-transparent" />
          <span className="font-mono2 text-xs">Loading dashboard telemetry...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-red-400" size={28} />
        <h2 className="font-display text-lg font-bold text-white">Failed to Load Overview</h2>
        <p className="text-sm text-slate-400 mt-1">{error}</p>
        <button
          onClick={load}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#2E9BFF]/40 bg-[#2E9BFF]/20 px-4 py-2 text-xs font-mono2 text-white hover:bg-[#2E9BFF]/30"
        >
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const recentProjects = data?.recent_projects || [];
  const recentEnquiries = data?.recent_enquiries || [];

  const cards = [
    {
      title: "Published Projects",
      value: metrics.published_projects ?? 0,
      sub: `${metrics.draft_projects ?? 0} draft(s)`,
      icon: CheckCircle2,
      color: "from-emerald-500/20 to-emerald-500/5",
      border: "border-emerald-500/30",
      accent: "text-emerald-400",
    },
    {
      title: "Total Enquiries",
      value: metrics.total_enquiries ?? 0,
      sub: `${metrics.new_enquiries ?? 0} new · ${metrics.qualified_leads ?? 0} qualified`,
      icon: Inbox,
      color: "from-[#2E9BFF]/20 to-[#00F2FE]/5",
      border: "border-[#2E9BFF]/30",
      accent: "text-[#00F2FE]",
    },
    {
      title: "Newsletter Subscribers",
      value: metrics.newsletter_subscribers ?? 0,
      sub: `${metrics.contacted_enquiries ?? 0} contacted leads`,
      icon: Mail,
      color: "from-amber-500/20 to-amber-500/5",
      border: "border-amber-500/30",
      accent: "text-amber-400",
    },
    {
      title: "Storage & Backend",
      value: metrics.database_driver || "Active",
      sub: "API Healthy",
      isText: true,
      icon: Database,
      color: "from-purple-500/20 to-purple-500/5",
      border: "border-purple-500/30",
      accent: "text-purple-400",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="pulse-dot h-2 w-2 rounded-full bg-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Control Center
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Real-time status of portfolio projects, enquiries, newsletter, and backend health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/growth/optimizer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-2.5 text-xs font-mono2 uppercase tracking-wider text-[#00F2FE] hover:bg-[#2E9BFF]/20 transition-all"
          >
            <Sparkles size={15} />
            <span>Page Optimizer</span>
          </Link>
          <Link
            to="/admin/projects/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(46,155,255,0.3)] transition-all hover:opacity-95 active:scale-95"
          >
            <Plus size={16} />
            <span>New Project</span>
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.title}
              className={`rounded-2xl border ${c.border} bg-gradient-to-b ${c.color} p-5 backdrop-blur-xl`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono2 uppercase tracking-wider text-slate-400">
                  {c.title}
                </span>
                <div className={`p-2 rounded-xl bg-white/[0.05] ${c.accent}`}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="mt-4">
                <div className={`font-display font-bold text-white ${c.isText ? "text-base truncate" : "text-3xl"}`}>
                  {c.value}
                </div>
                <div className="text-xs font-mono2 text-slate-400 mt-1">{c.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two-Column Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Enquiries */}
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Inbox size={18} className="text-[#00F2FE]" />
              <h2 className="font-display text-lg font-bold text-white">Recent Enquiries</h2>
            </div>
            <Link
              to="/admin/enquiries"
              className="text-xs font-mono2 uppercase tracking-wider text-[#2E9BFF] hover:text-[#00F2FE] flex items-center gap-1"
            >
              <span>Manage Leads</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {recentEnquiries.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-sm">
              No enquiries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentEnquiries.map((eq) => (
                <div key={eq.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm truncate">{eq.name}</span>
                      <span className="px-2 py-0.5 text-[10px] font-mono2 uppercase rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-[#00F2FE]">
                        {eq.status || "new"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {eq.company || eq.email} · {eq.need || "General"}
                    </div>
                  </div>
                  <Link
                    to="/admin/enquiries"
                    className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-xs text-slate-300 hover:text-white shrink-0"
                  >
                    Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Projects */}
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Layers size={18} className="text-[#00F2FE]" />
              <h2 className="font-display text-lg font-bold text-white">Recent Case Studies</h2>
            </div>
            <Link
              to="/admin/projects"
              className="text-xs font-mono2 uppercase tracking-wider text-[#2E9BFF] hover:text-[#00F2FE] flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-sm">
              No projects in the CMS yet.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentProjects.map((proj) => (
                <div key={proj.id} className="py-3 flex items-center justify-between gap-3 group">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-white text-sm group-hover:text-[#00F2FE] transition-colors truncate">
                        {proj.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono2 uppercase tracking-wider rounded-full border ${
                          proj.status === "published"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {proj.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {proj.client || "Confidential"} · {proj.category}
                    </div>
                  </div>
                  <Link
                    to={`/admin/projects/edit/${proj.id}`}
                    className="px-3 py-1 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-300 hover:text-white shrink-0"
                  >
                    Edit
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* System Status info box */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Activity size={20} className="text-[#00F2FE]" />
          <div>
            <div className="text-xs font-semibold text-white">Cortenex CMS & Growth Engine Active</div>
            <div className="text-xs text-slate-400">
              All public pages remain isolated and unaffected until you publish or approve updates.
            </div>
          </div>
        </div>
        <Link
          to="/admin/health"
          className="font-mono2 text-xs text-[#00F2FE] hover:underline shrink-0"
        >
          View System Health →
        </Link>
      </div>
    </div>
  );
}
