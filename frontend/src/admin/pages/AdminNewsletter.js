import React, { useEffect, useState, useCallback } from "react";
import { Mail, Search, Download, Trash2, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";
import ConfirmModal from "../components/ConfirmModal";

export default function AdminNewsletter() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 25;
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.listNewsletter({
        page,
        limit,
        search: search.trim() || undefined,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminApi.deleteNewsletter(deleteTarget.id);
      toast.success("Subscriber removed");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await adminApi.exportNewsletterCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cortenex-newsletter.csv";
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("Subscribers exported");
    } catch {
      toast.error("Export failed");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Subscriber"
        message={`Unsubscribe and remove "${deleteTarget?.email}" from the newsletter list?`}
        confirmLabel="Remove Subscriber"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Mail size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Audience
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Newsletter Subscribers
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} active subscriber(s)</p>
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-2.5 text-xs font-mono2 uppercase tracking-wider text-[#00F2FE] hover:bg-[#2E9BFF]/20"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="Search subscriber email..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00F2FE] focus:outline-none"
        />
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
          <div className="py-16 text-center text-sm text-slate-500">No subscribers found.</div>
        ) : (
          <>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#2E9BFF]/15 bg-white/[0.02] text-xs font-mono2 uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Email Address</th>
                  <th className="px-5 py-3.5">Subscribed On</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {items.map((sub) => (
                  <tr key={sub.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-white">{sub.email}</td>
                    <td className="px-5 py-3.5 text-xs font-mono2 text-slate-400">
                      {(sub.created_at || "").replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setDeleteTarget(sub)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                        title="Remove subscriber"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-xs font-mono2 text-slate-400">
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

