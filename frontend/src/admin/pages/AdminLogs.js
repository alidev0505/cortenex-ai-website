import React, { useEffect, useState, useCallback } from "react";
import { ScrollText, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { adminApi } from "../api";

export default function AdminLogs() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 25;
  const [entityType, setEntityType] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.listAuditLogs({
        page,
        limit,
        entity_type: entityType !== "all" ? entityType : undefined,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, entityType]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ScrollText size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Security & Compliance
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Activity & Audit Logs
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} recorded event(s)</p>
        </div>

        <select
          value={entityType}
          onChange={(e) => {
            setPage(1);
            setEntityType(e.target.value);
          }}
          className="rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] px-4 py-2.5 text-xs font-mono2 text-white focus:border-[#00F2FE] focus:outline-none"
        >
          <option value="all">All Event Categories</option>
          <option value="auth">Authentication</option>
          <option value="project">Portfolio Projects</option>
          <option value="seo">SEO Settings</option>
          <option value="enquiry">Enquiries</option>
          <option value="newsletter">Newsletter</option>
          <option value="geo">GEO</option>
          <option value="faq">AEO FAQs</option>
        </select>
      </div>

      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <RefreshCw className="animate-spin text-[#2E9BFF]" size={24} />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button onClick={load} className="mt-3 px-4 py-2 rounded-xl bg-[#2E9BFF]/20 text-xs text-white">
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">No audit events recorded yet.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#2E9BFF]/15 bg-white/[0.02] text-xs font-mono2 uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Admin</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {items.map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-xs font-mono2 text-slate-400 whitespace-nowrap">
                        {(log.created_at || "").replace("T", " ").slice(0, 19)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-md border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-[10.5px] font-mono2 text-[#00F2FE]">
                          {log.event_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-white">{log.admin_username}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs font-mono2 text-slate-400">
                <span>Page {page} of {totalPages}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-3 py-1 rounded-lg border border-white/10 disabled:opacity-40 flex items-center gap-1"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="px-3 py-1 rounded-lg border border-white/10 disabled:opacity-40 flex items-center gap-1"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

