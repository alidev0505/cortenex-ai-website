import React, { useEffect, useState, useCallback } from "react";
import {
  Inbox,
  Search,
  Download,
  Trash2,
  Mail,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";
import ConfirmModal from "../components/ConfirmModal";

const LEAD_STATUSES = [
  { id: "new", label: "New", badge: "border-[#00F2FE]/40 bg-[#00F2FE]/10 text-[#00F2FE]" },
  { id: "contacted", label: "Contacted", badge: "border-blue-500/40 bg-blue-500/10 text-blue-300" },
  { id: "qualified", label: "Qualified", badge: "border-purple-500/40 bg-purple-500/10 text-purple-300" },
  { id: "proposal", label: "Proposal", badge: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  { id: "converted", label: "Converted", badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  { id: "archived", label: "Archived", badge: "border-slate-600/40 bg-slate-700/20 text-slate-400" },
];

export default function AdminEnquiries() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 15;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState("new");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.listEnquiries({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = (item) => {
    setSelected(item);
    setEditStatus(item.status || "new");
    setEditNotes(item.notes || "");
  };

  const handleSaveDetail = async () => {
    if (!selected) return;
    try {
      setSaving(true);
      const res = await adminApi.updateEnquiry(selected.id, {
        status: editStatus,
        notes: editNotes,
      });
      toast.success("Lead updated");
      setSelected(res.enquiry);
      setItems((prev) => prev.map((e) => (e.id === selected.id ? res.enquiry : e)));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminApi.deleteEnquiry(deleteTarget.id);
      toast.success("Enquiry deleted");
      if (selected?.id === deleteTarget.id) setSelected(null);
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
      const blob = await adminApi.exportEnquiriesCsv({
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cortenex-enquiries.csv";
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch (err) {
      toast.error("Export failed");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const statusMeta = (st) => LEAD_STATUSES.find((s) => s.id === (st || "new")) || LEAD_STATUSES[0];

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        message={`Delete enquiry from "${deleteTarget?.name}" (${deleteTarget?.email})? This cannot be undone.`}
        confirmLabel="Delete Enquiry"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Inbox size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Lead CRM
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Enquiries & Leads
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} enquiry record(s) found</p>
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-2.5 text-xs font-mono2 uppercase tracking-wider text-[#00F2FE] hover:bg-[#2E9BFF]/20"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search name, email, or company..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00F2FE] focus:outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] px-3.5 py-2.5 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            aria-label="From date"
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] px-3 py-2.5 text-xs text-slate-300 focus:border-[#00F2FE] focus:outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            aria-label="To date"
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] px-3 py-2.5 text-xs text-slate-300 focus:border-[#00F2FE] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Table */}
        <div className={`${selected ? "lg:col-span-7" : "lg:col-span-12"} rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 overflow-hidden`}>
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
            <div className="py-16 text-center text-sm text-slate-500">No enquiries match your filters.</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#2E9BFF]/15 bg-white/[0.02] text-xs font-mono2 uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Lead</th>
                      <th className="px-4 py-3">Need / Budget</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {items.map((item) => {
                      const sm = statusMeta(item.status);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => openDetail(item)}
                          className={`cursor-pointer hover:bg-white/[0.03] transition-colors ${selected?.id === item.id ? "bg-[#2E9BFF]/10" : ""}`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-white">{item.name}</div>
                            <div className="text-xs text-slate-400 truncate max-w-[200px]">{item.email}</div>
                            {item.company && (
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building2 size={11} /> {item.company}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-300">
                            <div>{item.need || "General"}</div>
                            <div className="text-slate-500 font-mono2">{item.budget || "—"}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono2 uppercase ${sm.badge}`}>
                              {sm.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-mono2 text-slate-400 whitespace-nowrap">
                            {(item.created_at || "").slice(0, 10)}
                          </td>
                          <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                              title="Delete enquiry"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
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

        {/* Detail Drawer */}
        {selected && (
          <div className="lg:col-span-5 rounded-2xl border border-[#2E9BFF]/25 bg-[#080E1A] p-6 space-y-5 h-fit sticky top-6">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">{selected.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{selected.company || "No company specified"}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Email:</span>
                <a href={`mailto:${selected.email}`} className="text-[#00F2FE] hover:underline flex items-center gap-1">
                  <Mail size={13} /> {selected.email}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Need / Budget:</span>
                <span className="text-white">{selected.need || "—"} · {selected.budget || "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Submitted:</span>
                <span className="text-slate-300 font-mono2 flex items-center gap-1">
                  <Calendar size={12} /> {(selected.created_at || "").replace("T", " ").slice(0, 19)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#03060C] p-4">
              <div className="text-[10px] font-mono2 uppercase tracking-wider text-slate-500 mb-1.5">
                Message
              </div>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selected.message}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                  Lead Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#2E9BFF]/25 bg-[#03060C] px-3.5 py-2 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                  Internal Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Call notes, next steps, scope details..."
                  className="w-full rounded-xl border border-[#2E9BFF]/25 bg-[#03060C] px-3.5 py-2 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={handleSaveDetail}
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
                >
                  <Save size={14} /> {saving ? "Saving..." : "Save Lead"}
                </button>
                <a
                  href={`mailto:${selected.email}?subject=Re: Cortenex AI — ${encodeURIComponent(selected.need || "Your Project")}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white hover:bg-white/[0.1]"
                >
                  <Mail size={14} /> Reply
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

