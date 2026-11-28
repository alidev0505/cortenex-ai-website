import React, { useEffect, useState, useCallback } from "react";
import { TrendingUp, RefreshCw, ShieldCheck, MousePointerClick, MessageSquare, Mail, Eye } from "lucide-react";
import { adminApi } from "../api";

export default function AdminCro() {
  const [days, setDays] = useState(30);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = customFrom && customTo ? { start_date: customFrom, end_date: customTo } : { days };
      const res = await adminApi.getCroAnalytics(params);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [days, customFrom, customTo]);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Search & Growth · CRO
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Conversion Rate Optimization
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Privacy-conscious first-party funnel, CTA clicks, and UTM attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => {
                setCustomFrom("");
                setCustomTo("");
                setDays(d);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono2 ${
                !customFrom && days === d
                  ? "bg-[#2E9BFF]/25 border border-[#2E9BFF]/45 text-white"
                  : "border border-white/10 bg-[#080E1A] text-slate-400 hover:text-white"
              }`}
            >
              {d} Days
            </button>
          ))}
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#080E1A] px-2.5 py-2 text-xs text-slate-300"
          />
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#080E1A] px-2.5 py-2 text-xs text-slate-300"
          />
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 flex items-center gap-2.5 text-xs text-emerald-200">
        <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
        <span>Privacy-first tracking: zero IP addresses, zero user-agents, zero cookies, and zero personal visitor data stored.</span>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><RefreshCw className="animate-spin text-[#2E9BFF]" size={24} /></div>
      ) : error ? (
        <div className="p-8 text-center text-sm text-red-400">{error}</div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#2E9BFF]/25 bg-[#080E1A] p-5">
              <div className="flex items-center justify-between text-xs font-mono2 text-slate-400">
                <span>Page Views</span> <Eye size={15} className="text-[#00F2FE]" />
              </div>
              <div className="text-3xl font-bold text-white mt-2">{s.page_views ?? 0}</div>
              <div className="text-xs text-slate-400 mt-1">{s.case_study_views ?? 0} case study views</div>
            </div>

            <div className="rounded-2xl border border-[#2E9BFF]/25 bg-[#080E1A] p-5">
              <div className="flex items-center justify-between text-xs font-mono2 text-slate-400">
                <span>CTA Clicks</span> <MousePointerClick size={15} className="text-[#00F2FE]" />
              </div>
              <div className="text-3xl font-bold text-white mt-2">{s.cta_clicks ?? 0}</div>
              <div className="text-xs text-slate-400 mt-1">CTR: {s.cta_click_rate_pct ?? 0}%</div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#080E1A] p-5">
              <div className="flex items-center justify-between text-xs font-mono2 text-slate-400">
                <span>WhatsApp Clicks</span> <MessageSquare size={15} className="text-emerald-400" />
              </div>
              <div className="text-3xl font-bold text-white mt-2">{s.whatsapp_clicks ?? 0}</div>
              <div className="text-xs text-slate-400 mt-1">{s.discovery_call_clicks ?? 0} discovery call clicks</div>
            </div>

            <div className="rounded-2xl border border-purple-500/25 bg-[#080E1A] p-5">
              <div className="flex items-center justify-between text-xs font-mono2 text-slate-400">
                <span>Form Submissions</span> <Mail size={15} className="text-purple-400" />
              </div>
              <div className="text-3xl font-bold text-white mt-2">{s.contact_form_submissions ?? 0}</div>
              <div className="text-xs text-slate-400 mt-1">CVR: {s.contact_conversion_rate_pct ?? 0}% · {s.newsletter_submissions ?? 0} newsletter</div>
            </div>
          </div>

          {data.total_events === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#080E1A] p-12 text-center text-sm text-slate-400">
              No conversion events recorded for this date range yet. Real user interactions on the public site will populate this dashboard automatically.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Funnel */}
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-white">Visitor-to-Enquiry Funnel</h2>
                <div className="space-y-3">
                  {(data.funnel || []).map((stage) => {
                    const max = Math.max(1, data.funnel[0]?.count || 1);
                    const pct = Math.min(100, Math.round((stage.count / max) * 100));
                    return (
                      <div key={stage.stage} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">{stage.stage}</span>
                          <span className="font-mono2 text-[#00F2FE]">{stage.count}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CTA Performance */}
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-white">CTA Performance</h2>
                {(data.cta_performance || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No CTA click identifiers recorded yet.</p>
                ) : (
                  <div className="divide-y divide-white/[0.05] text-xs">
                    {data.cta_performance.map((row) => (
                      <div key={row.cta_id} className="py-2.5 flex justify-between">
                        <span className="font-mono2 text-slate-200">{row.cta_id}</span>
                        <span className="font-semibold text-[#00F2FE]">{row.clicks} clicks</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* UTM Attribution */}
              <div className="lg:col-span-2 rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-white">UTM Source & Campaign Attribution</h2>
                {(data.utm_attribution || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No UTM-tagged visits recorded in this period.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 font-mono2 uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Source</th>
                        <th className="py-2">Medium</th>
                        <th className="py-2">Campaign</th>
                        <th className="py-2 text-right">Events</th>
                        <th className="py-2 text-right">Conversions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {data.utm_attribution.map((u, i) => (
                        <tr key={i}>
                          <td className="py-2 text-white">{u.source}</td>
                          <td className="py-2 text-slate-300">{u.medium}</td>
                          <td className="py-2 text-slate-300">{u.campaign}</td>
                          <td className="py-2 text-right font-mono2 text-slate-300">{u.events}</td>
                          <td className="py-2 text-right font-mono2 text-emerald-400">{u.conversions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

