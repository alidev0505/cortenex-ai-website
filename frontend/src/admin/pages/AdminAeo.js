import React, { useEffect, useState, useCallback } from "react";
import { HelpCircle, Plus, Edit3, Trash2, ArrowUp, ArrowDown, Save, X, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";
import ConfirmModal from "../components/ConfirmModal";

const CATEGORIES = [
  "AI Automation",
  "AI Receptionist",
  "Lead Generation",
  "AI Agents",
  "Business Automation",
  "Pricing",
  "General",
];

const EMPTY_FAQ = {
  question: "",
  direct_answer: "",
  detailed_answer: "",
  slug: "",
  category: "AI Automation",
  service_id: "ai-automation",
  page_slug: "services",
  target_question: "",
  search_intent: "commercial",
  internal_links: [],
  status: "published",
  display_order: 0,
};

export default function AdminAeo() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null or faq obj
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.listFaqs();
      setFaqs(res.faqs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing.id) {
        await adminApi.updateFaq(editing.id, editing);
        toast.success("FAQ updated");
      } else {
        await adminApi.createFaq({ ...editing, display_order: faqs.length + 1 });
        toast.success("FAQ created");
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx, dir) => {
    const next = [...faqs];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setFaqs(next);
    try {
      await adminApi.reorderFaqs(next.map((f) => f.id));
    } catch (err) {
      toast.error(err.message);
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteFaq(deleteTarget.id);
      toast.success("FAQ deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete FAQ"
        message={`Delete "${deleteTarget?.question}"?`}
        confirmLabel="Delete FAQ"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle size={16} className="text-[#00F2FE]" />
            <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
              Search & Growth · AEO
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Answer Engine Optimization (FAQs)
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage published FAQs rendered on the Services page and <code className="text-[#00F2FE]">FAQPage</code> JSON-LD schema.
          </p>
        </div>

        <button
          onClick={() => setEditing({ ...EMPTY_FAQ })}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black"
        >
          <Plus size={15} /> Add FAQ
        </button>
      </div>

      {/* Editor Modal / Panel */}
      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl border border-[#2E9BFF]/35 bg-[#080E1A] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-lg font-bold text-white">
              {editing.id ? "Edit FAQ" : "New FAQ"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white">
              <X size={18} />
            </button>
          </div>

          <div>
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Question *</label>
            <input
              type="text"
              required
              value={editing.question}
              onChange={(e) => setEditing({ ...editing, question: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Direct Answer (40–70 words ideal for AEO) *</label>
            <textarea
              rows={3}
              required
              value={editing.direct_answer}
              onChange={(e) => setEditing({ ...editing, direct_answer: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Target Page</label>
              <select
                value={editing.page_slug}
                onChange={(e) => setEditing({ ...editing, page_slug: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-white"
              >
                <option value="services">Services (/services)</option>
                <option value="home">Home (/)</option>
                <option value="about">About (/about)</option>
                <option value="contact">Contact (/contact)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Search Intent</label>
              <select
                value={editing.search_intent}
                onChange={(e) => setEditing({ ...editing, search_intent: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-white"
              >
                <option value="commercial">Commercial</option>
                <option value="informational">Informational</option>
                <option value="transactional">Transactional</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-white"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-white/10 text-xs text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2 text-xs font-semibold text-black">
              <Save size={14} /> {saving ? "Saving..." : "Save FAQ"}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/80 divide-y divide-white/[0.06]">
        {loading ? (
          <div className="py-16 flex justify-center"><RefreshCw className="animate-spin text-[#2E9BFF]" size={24} /></div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-400">{error}</div>
        ) : faqs.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">No FAQs configured yet.</div>
        ) : (
          faqs.map((faq, idx) => (
            <div key={faq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono2 uppercase border ${faq.status === "published" ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-300"}`}>
                    {faq.status}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.05] text-[10px] font-mono2 text-[#00F2FE]">
                    {faq.category}
                  </span>
                  <span className="text-[10px] font-mono2 text-slate-500">/{faq.page_slug}</span>
                </div>
                <h3 className="font-semibold text-white text-sm">{faq.question}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{faq.direct_answer}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => handleMove(idx, -1)} disabled={idx === 0} className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"><ArrowUp size={15} /></button>
                <button onClick={() => handleMove(idx, 1)} disabled={idx === faqs.length - 1} className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"><ArrowDown size={15} /></button>
                <button onClick={() => setEditing(faq)} className="p-1.5 text-slate-400 hover:text-white"><Edit3 size={15} /></button>
                <button onClick={() => setDeleteTarget(faq)} className="p-1.5 text-slate-400 hover:text-red-400"><Trash2 size={15} /></button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

