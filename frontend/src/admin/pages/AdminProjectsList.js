import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  Briefcase,
  CheckCircle,
  Clock,
  Video,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";
import ConfirmModal from "../components/ConfirmModal";

const PAGE_SIZE = 10;

export default function AdminProjectsList() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("order"); // "order" | "newest" | "title"
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.listProjects({ limit: 200 });
      setProjects(res.projects || []);
    } catch (err) {
      setError(err.message || "Failed to load projects from backend");
      toast.error("Failed to load projects: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(projects.map((p) => p.category).filter(Boolean));
    return ["all", ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.client && p.client.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.industry && p.industry.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "all" ? true : p.status === statusFilter;
      const matchesCat = categoryFilter === "all" ? true : p.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCat;
    });

    const sorted = [...list];
    if (sortBy === "newest") {
      sorted.sort((a, b) => (b.updated_at || b.created_at || "").localeCompare(a.updated_at || a.created_at || ""));
    } else if (sortBy === "title") {
      sorted.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else {
      sorted.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }
    return sorted;
  }, [projects, searchTerm, statusFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProjects = filteredProjects.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, categoryFilter, sortBy]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminApi.deleteProject(deleteTarget.id);
      toast.success("Project deleted successfully");
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Delete failed: " + err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (proj) => {
    const newStatus = proj.status === "published" ? "draft" : "published";
    try {
      await adminApi.updateProject(proj.id, { ...proj, status: newStatus });
      toast.success(`Project set to ${newStatus}`);
      setProjects((prev) => prev.map((p) => (p.id === proj.id ? { ...p, status: newStatus } : p)));
    } catch (err) {
      toast.error("Status update failed: " + err.message);
    }
  };

  const handleBulkStatus = async (newStatus) => {
    if (selectedIds.length === 0) return;
    try {
      setBulkBusy(true);
      await adminApi.bulkUpdateProjectStatus(selectedIds, newStatus);
      toast.success(`Updated ${selectedIds.length} project(s) to ${newStatus}`);
      setProjects((prev) =>
        prev.map((p) => (selectedIds.includes(p.id) ? { ...p, status: newStatus } : p))
      );
      setSelectedIds([]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleSelectAllPage = () => {
    const pageIds = pagedProjects.map((p) => p.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Case Study"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Portfolio CMS Studio
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Case Studies & Projects
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {filteredProjects.length} matching project(s) · {projects.length} total
          </p>
        </div>

        <Link
          to="/admin/projects/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(46,155,255,0.3)] transition-all hover:opacity-95 active:scale-95"
        >
          <Plus size={16} />
          <span>New Case Study</span>
        </Link>
      </div>

      {/* Filter, Category, Sort & Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by title, client, industry or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00F2FE] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#080E1A] px-3 py-2 text-xs font-mono2 text-slate-300 focus:border-[#00F2FE] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === "all" ? "All Categories" : c}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#080E1A] px-3 py-2 text-xs font-mono2 text-slate-300 focus:border-[#00F2FE] focus:outline-none"
          >
            <option value="order">Sort: Display Order</option>
            <option value="newest">Sort: Recently Updated</option>
            <option value="title">Sort: Title A–Z</option>
          </select>

          {["all", "published", "draft"].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-mono2 uppercase tracking-wider transition-colors ${
                statusFilter === tab
                  ? "border border-[#2E9BFF]/40 bg-[#2E9BFF]/20 text-white"
                  : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2E9BFF]/35 bg-[#2E9BFF]/10 px-4 py-3">
          <span className="text-xs font-mono2 text-white">
            {selectedIds.length} project(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkStatus("published")}
              disabled={bulkBusy}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-mono2 text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              Bulk Publish
            </button>
            <button
              onClick={() => handleBulkStatus("draft")}
              disabled={bulkBusy}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-xs font-mono2 text-amber-300 hover:bg-amber-500/30 disabled:opacity-50"
            >
              Bulk Set Draft
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-lg bg-white/[0.05] text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Projects Table Card */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 overflow-hidden backdrop-blur-xl">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#2E9BFF] border-t-transparent" />
            <span className="font-mono2 text-xs">Loading case study database...</span>
          </div>
        ) : error ? (
          <div className="py-16 px-6 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-mono2 mb-3">
              Backend Connection Error
            </div>
            <p className="text-sm text-slate-300 max-w-md mx-auto">{error}</p>
            <button
              onClick={fetchProjects}
              className="mt-4 px-4 py-2 rounded-xl border border-[#2E9BFF]/40 bg-[#2E9BFF]/20 hover:bg-[#2E9BFF]/30 text-xs font-mono2 text-white transition-colors"
            >
              Retry Connection
            </button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">
            No case studies match your filters.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#2E9BFF]/15 bg-white/[0.02] text-xs font-mono2 uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={pagedProjects.length > 0 && pagedProjects.every((p) => selectedIds.includes(p.id))}
                        onChange={toggleSelectAllPage}
                        aria-label="Select all on page"
                        className="rounded border-slate-600 bg-[#03060C]"
                      />
                    </th>
                    <th className="px-4 py-3.5">Case Study & Client</th>
                    <th className="px-4 py-3.5">Industry & Stack</th>
                    <th className="px-4 py-3.5">Key Metric</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {pagedProjects.map((p) => {
                    const metric = p.metrics?.[0] ? `${p.metrics[0][0]} — ${p.metrics[0][1]}` : "—";
                    const hasLoom = Boolean(p.loom_url || p.loom_embed_url);
                    const archCount = p.architecture?.length || 0;
                    const checked = selectedIds.includes(p.id);

                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-4">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                              )
                            }
                            aria-label={`Select ${p.title}`}
                            className="rounded border-slate-600 bg-[#03060C]"
                          />
                        </td>
                        <td className="px-4 py-4 min-w-[230px]">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white truncate">{p.title}</span>
                            {hasLoom && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border border-purple-500/40 bg-purple-500/10 text-[9.5px] font-mono2 text-purple-300">
                                <Video size={10} /> LOOM
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-1 truncate flex items-center gap-2">
                            <span>{p.client || "Confidential Client"}</span>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-500 font-mono2 text-[11px]">{p.category}</span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-300 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 font-mono2 text-[10.5px] uppercase text-[#00F2FE]">
                              {p.industry || "general"}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono2">
                              {archCount} stages · {p.stack?.length || 0} tech
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-xs font-mono2 text-[#00F2FE] max-w-[200px] truncate">
                          {metric}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleStatus(p)}
                            title="Click to toggle status"
                            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono2 uppercase tracking-wider rounded-full border transition-all ${
                              p.status === "published"
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                : "border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                            }`}
                          >
                            {p.status === "published" ? (
                              <>
                                <CheckCircle size={12} /> Published
                              </>
                            ) : (
                              <>
                                <Clock size={12} /> Draft
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-4 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {p.status === "published" && p.slug && (
                              <a
                                href={`/work/${p.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 rounded-lg text-slate-400 hover:text-[#00F2FE] hover:bg-white/[0.06] transition-colors"
                                title="View public case study"
                              >
                                <ExternalLink size={15} />
                              </a>
                            )}
                            <Link
                              to={`/admin/projects/edit/${p.id}`}
                              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                              title="Edit case study"
                            >
                              <Edit3 size={15} />
                            </Link>
                            <button
                              onClick={() => setDeleteTarget(p)}
                              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                              title="Delete case study"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5 text-xs font-mono2 text-slate-400">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-40"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-40"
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
