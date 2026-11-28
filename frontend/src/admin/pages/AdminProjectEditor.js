import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Sparkles,
  Video,
  BookOpen,
  Cpu,
  BarChart3,
  Link2,
  CheckCircle2,
  ExternalLink,
  Layers,
  Image as ImageIcon,
  Globe
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, safeLoomEmbedUrl, getEmptyProjectTemplate } from "../api";

const INDUSTRIES = [
  "ecommerce",
  "education",
  "real-estate",
  "logistics",
  "healthcare",
  "retail",
  "finance",
  "manufacturing",
  "energy",
  "general",
];

const TABS = [
  { id: "basic", label: "1. Basic & Media", icon: Video },
  { id: "story", label: "2. Deep Story", icon: BookOpen },
  { id: "arch", label: "3. Architecture & Tech", icon: Cpu },
  { id: "metrics", label: "4. Metrics & Quote", icon: BarChart3 },
  { id: "links", label: "5. Links & Gallery", icon: Link2 },
  { id: "seo", label: "6. SEO & Social", icon: Globe },
];

export default function AdminProjectEditor() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("basic");
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(getEmptyProjectTemplate);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (!isEditing) {
      setInitialSnapshot(JSON.stringify(getEmptyProjectTemplate()));
      return;
    }

    async function loadProject() {
      try {
        setLoading(true);
        const res = await adminApi.getProject(id);
        if (res?.project) {
          setForm(res.project);
          setInitialSnapshot(JSON.stringify(res.project));
        }
      } catch (err) {
        toast.error("Failed to load project: " + err.message);
        navigate("/admin/projects");
      } finally {
        setLoading(false);
      }
    }
    loadProject();
  }, [id, isEditing, navigate]);

  const isDirty = Boolean(initialSnapshot) && JSON.stringify(form) !== initialSnapshot;

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (isDirty && !saving) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, saving]);

  const handleTitleChange = (e) => {
    const val = e.target.value;
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: !isEditing ? val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") : prev.slug,
    }));
  };

  // Safe Loom embed computation
  const loomEmbedUrl = safeLoomEmbedUrl(form.loom_url);

  // Architecture Stage Handlers
  const addArchStage = () => {
    setForm((prev) => ({
      ...prev,
      architecture: [...prev.architecture, ["", ""]],
    }));
  };

  const updateArchStage = (idx, fieldIdx, value) => {
    setForm((prev) => {
      const copy = prev.architecture.map((item, i) => {
        if (i !== idx) return item;
        const next = [...item];
        next[fieldIdx] = value;
        return next;
      });
      return { ...prev, architecture: copy };
    });
  };

  const removeArchStage = (idx) => {
    setForm((prev) => ({
      ...prev,
      architecture: prev.architecture.filter((_, i) => i !== idx),
    }));
  };

  // Metrics Handlers [value, label, note]
  const addMetric = () => {
    setForm((prev) => ({
      ...prev,
      metrics: [...prev.metrics, ["", "", ""]],
    }));
  };

  const updateMetric = (idx, fieldIdx, value) => {
    setForm((prev) => {
      const copy = prev.metrics.map((item, i) => {
        if (i !== idx) return item;
        const next = [...item];
        next[fieldIdx] = value;
        return next;
      });
      return { ...prev, metrics: copy };
    });
  };

  const removeMetric = (idx) => {
    setForm((prev) => ({
      ...prev,
      metrics: prev.metrics.filter((_, i) => i !== idx),
    }));
  };

  // Tech Stack Tag Handlers
  const handleAddTag = (e) => {
    if (e.key === "Enter" || e.type === "click") {
      e.preventDefault();
      const trimmed = tagInput.trim();
      if (trimmed && !form.stack.includes(trimmed)) {
        setForm((prev) => ({ ...prev, stack: [...prev.stack, trimmed] }));
        setTagInput("");
      }
    }
  };

  const removeTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      stack: prev.stack.filter((t) => t !== tag),
    }));
  };

  // Screenshots Handlers
  const addScreenshot = () => {
    setForm((prev) => ({
      ...prev,
      screenshots: [...prev.screenshots, { url: "", caption: "" }],
    }));
  };

  const updateScreenshot = (idx, field, value) => {
    setForm((prev) => {
      const copy = prev.screenshots.map((s, i) => {
        if (i !== idx) return s;
        return { ...s, [field]: value };
      });
      return { ...prev, screenshots: copy };
    });
  };

  const removeScreenshot = (idx) => {
    setForm((prev) => ({
      ...prev,
      screenshots: prev.screenshots.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Project title is required.");
      setActiveTab("basic");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...form,
        title: form.title.trim(),
        slug: form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        label: form.label.trim() || `${form.category} · Production`,
        loom_url: form.loom_url.trim(),
        loom_embed_url: loomEmbedUrl || "",
        architecture: form.architecture.filter((a) => a[0].trim() || a[1].trim()),
        metrics: form.metrics.filter((m) => m[0].trim() || m[1].trim()),
        screenshots: form.screenshots.filter((s) => s.url.trim()),
      };

      if (isEditing) {
        await adminApi.updateProject(id, payload);
        toast.success("Case study updated successfully!");
      } else {
        await adminApi.createProject(payload);
        toast.success("Case study created successfully!");
      }
      navigate("/admin/projects");
    } catch (err) {
      toast.error("Save error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2E9BFF] border-t-transparent" />
        <span className="font-mono2 text-xs">Loading complete case study data...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin/projects"
          className="inline-flex items-center gap-2 text-xs font-mono2 uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Projects List</span>
        </Link>
        <span className="font-mono2 text-xs text-slate-500">
          Case Study Studio · v2.5
        </span>
      </div>

      <div className="rounded-3xl border border-[#2E9BFF]/25 bg-[#080E1A]/95 p-6 sm:p-10 backdrop-blur-2xl shadow-[0_20px_60px_rgba(3,6,12,0.9)]">
        {/* Header with Title and Status toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#2E9BFF]/15 pb-6 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-[#00F2FE]" />
              <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
                {isEditing ? "Case Study Editor" : "New Case Study"}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
              {isEditing ? form.title || "Edit Case Study" : "Create Case Study"}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-[#03060C] border border-[#2E9BFF]/25 rounded-xl px-3 py-1.5">
              <span className="text-xs font-mono2 text-slate-400">Status:</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="bg-transparent text-xs font-mono2 uppercase tracking-wider text-white focus:outline-none cursor-pointer"
              >
                <option value="draft" className="bg-[#050A14] text-amber-400">Draft</option>
                <option value="published" className="bg-[#050A14] text-emerald-400">Published</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(46,155,255,0.3)] transition-all hover:opacity-95 active:scale-95 disabled:opacity-50"
            >
              <Save size={15} />
              <span>{saving ? "Saving..." : "Save Project"}</span>
            </button>
          </div>
        </div>

        {/* ── Navigation Tabs ── */}
        <div className="flex items-center gap-2 border-b border-white/10 overflow-x-auto py-3 scrollbar-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono2 uppercase tracking-wider whitespace-nowrap transition-all ${active
                    ? "bg-[#2E9BFF]/20 text-white border border-[#2E9BFF]/40 shadow-[0_0_15px_rgba(46,155,255,0.2)]"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.03]"
                  }`}
              >
                <Icon size={14} className={active ? "text-[#00F2FE]" : "text-slate-500"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Tab Contents Form ── */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* ========================================================================= */}
          {/* TAB 1: BASIC & MEDIA */}
          {/* ========================================================================= */}
          {activeTab === "basic" && (
            <div className="space-y-6">
              {/* Title & Slug */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Case Study Title *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={handleTitleChange}
                    placeholder="e.g. EduChain – AI University Management System"
                    required
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="e.g. educhain-ai-university-management-system"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm font-mono2 text-[#00F2FE] placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>

              {/* Category, Industry Filter, & Label Pill */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Generative AI & RAG"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Industry Filter
                  </label>
                  <select
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind} className="bg-[#050A14]">{ind}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Card Badge Label
                  </label>
                  <input
                    type="text"
                    value={form.label}
                    onChange={(e) => setForm({ ...form, label: e.target.value })}
                    placeholder="e.g. Education · Generative AI & RAG"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>

              {/* Client, Duration & Team */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Client Organization
                  </label>
                  <input
                    type="text"
                    value={form.client}
                    onChange={(e) => setForm({ ...form, client: e.target.value })}
                    placeholder="e.g. Higher Education Institutions"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Timeline / Duration
                  </label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="e.g. 8 weeks to pilot rollout"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Assigned Squad / Team
                  </label>
                  <input
                    type="text"
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                    placeholder="e.g. 4 Cortenex engineers + PM"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>

              {/* Loom Video Embed Section */}
              <div className="rounded-2xl border border-[#2E9BFF]/25 bg-[#03070E] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Video size={16} className="text-[#00F2FE]" />
                    <span className="text-xs font-mono2 uppercase tracking-wider text-slate-200">
                      Loom Video Walkthrough (Safe Embed)
                    </span>
                  </div>
                  {loomEmbedUrl ? (
                    <span className="text-[11px] font-mono2 text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={13} /> Valid Loom Video Detected
                    </span>
                  ) : form.loom_url ? (
                    <span className="text-[11px] font-mono2 text-amber-400">
                      Could not extract Loom Video ID (Verify URL format)
                    </span>
                  ) : null}
                </div>

                <input
                  type="url"
                  value={form.loom_url}
                  onChange={(e) => setForm({ ...form, loom_url: e.target.value })}
                  placeholder="https://www.loom.com/share/f57ef261b2434d7ab0c5538027821c04"
                  className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#080E1A] px-4 py-2.5 text-sm font-mono2 text-[#00F2FE] placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                />

                {/* Live Embedded Preview */}
                {loomEmbedUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-[#2E9BFF]/30 bg-black aspect-[16/9] max-w-2xl mx-auto shadow-2xl relative">
                    <iframe
                      src={loomEmbedUrl}
                      title="Loom Walkthrough Preview"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </div>

              {/* Thumbnail & Cover Image URLs */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Listing Thumbnail Image URL
                  </label>
                  <input
                    type="text"
                    value={form.thumbnail_url}
                    onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
                    placeholder="https://example.com/thumbnail.jpg"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1.5">
                    Case Study Cover Image URL
                  </label>
                  <input
                    type="text"
                    value={form.cover_image_url}
                    onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                    placeholder="https://example.com/cover.jpg"
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: DEEP STORY & NARRATIVE */}
          {/* ========================================================================= */}
          {activeTab === "story" && (
            <div className="space-y-6">
              {/* Card Listing Highlights */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
                <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                  Public Listing Card Highlights
                </span>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                    Problem Summary (Shown on Work Grid Card)
                  </label>
                  <textarea
                    rows={2}
                    value={form.problem}
                    onChange={(e) => setForm({ ...form, problem: e.target.value })}
                    placeholder="e.g. Faculty spent 20+ hours weekly preparing slides, assignments, and grading repetitive assessments."
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                    Built Summary (Shown on Work Grid Card)
                  </label>
                  <textarea
                    rows={2}
                    value={form.built}
                    onChange={(e) => setForm({ ...form, built: e.target.value })}
                    placeholder="e.g. RAG & Gemini-powered academic platform generating lectures, slides, quizzes, and automated grading."
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>

              {/* 3-Chapter Deep Story */}
              <div className="space-y-4">
                <span className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                  Detailed 3-Chapter Narrative
                </span>

                <div className="p-4 rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono2 text-xs text-[#2E9BFF]">CHAPTER 01</span>
                    <span className="text-sm font-semibold text-white">The Context</span>
                  </div>
                  <textarea
                    rows={4}
                    value={form.story.context}
                    onChange={(e) => setForm({ ...form, story: { ...form.story, context: e.target.value } })}
                    placeholder="Describe the operational status quo, pain points, and why traditional methods fell short..."
                    className="w-full rounded-xl border border-white/10 bg-[#080E1A] p-3 text-sm text-slate-200 placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>

                <div className="p-4 rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono2 text-xs text-[#2E9BFF]">CHAPTER 02</span>
                    <span className="text-sm font-semibold text-white">The Approach</span>
                  </div>
                  <textarea
                    rows={4}
                    value={form.story.approach}
                    onChange={(e) => setForm({ ...form, story: { ...form.story, approach: e.target.value } })}
                    placeholder="Explain the technical architecture, custom models chosen, and how your engineering team executed..."
                    className="w-full rounded-xl border border-white/10 bg-[#080E1A] p-3 text-sm text-slate-200 placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>

                <div className="p-4 rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono2 text-xs text-[#2E9BFF]">CHAPTER 03</span>
                    <span className="text-sm font-semibold text-white">The Outcome</span>
                  </div>
                  <textarea
                    rows={4}
                    value={form.story.outcome}
                    onChange={(e) => setForm({ ...form, story: { ...form.story, outcome: e.target.value } })}
                    placeholder="Highlight production results, ROI, reduction in latency or manual effort, and client adoption..."
                    className="w-full rounded-xl border border-white/10 bg-[#080E1A] p-3 text-sm text-slate-200 placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: SYSTEM ARCHITECTURE & TECH STACK */}
          {/* ========================================================================= */}
          {activeTab === "arch" && (
            <div className="space-y-6">
              {/* Architecture Pipeline Stages Repeater */}
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                      Architecture Flow Pipeline
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Stages displayed in the animated ArchFlow system on the case study page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addArchStage}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-xs font-mono2 text-[#00F2FE] hover:bg-[#2E9BFF]/20"
                  >
                    <Plus size={14} /> Add Stage
                  </button>
                </div>

                <div className="space-y-3">
                  {form.architecture.map(([name, desc], idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl border border-white/10 bg-[#080E1A]">
                      <span className="font-mono2 text-xs text-[#00F2FE] mt-2.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <div className="flex-1 grid sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          placeholder="Stage Name (e.g. FAISS Vector Store)"
                          value={name}
                          onChange={(e) => updateArchStage(idx, 0, e.target.value)}
                          className="sm:col-span-1 rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs font-semibold text-white focus:border-[#00F2FE] focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Description (e.g. Indexes academic material for high-accuracy retrieval)"
                          value={desc}
                          onChange={(e) => updateArchStage(idx, 1, e.target.value)}
                          className="sm:col-span-2 rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-slate-300 focus:border-[#00F2FE] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeArchStage(idx)}
                        className="p-2 text-slate-500 hover:text-red-400 transition-colors mt-0.5 shrink-0"
                        title="Remove stage"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tech Stack Pills Manager */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
                <span className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                  Technologies & Tools Used
                </span>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    placeholder="Type a technology (e.g. Gemini 1.5 Pro, FAISS, PyTorch, React) and press Enter"
                    className="flex-1 rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-4 py-2 rounded-xl border border-[#2E9BFF]/40 bg-[#2E9BFF]/20 text-xs font-mono2 text-white hover:bg-[#2E9BFF]/30"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {form.stack.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#2E9BFF]/30 bg-[#0B132B]/70 text-xs font-mono2 text-slate-200"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="text-slate-500 hover:text-red-400 ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {form.stack.length === 0 && (
                    <span className="text-xs text-slate-500 italic">No technologies added yet.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 4: METRICS & CLIENT QUOTE */}
          {/* ========================================================================= */}
          {activeTab === "metrics" && (
            <div className="space-y-6">
              {/* 3-Part Metrics Repeater */}
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                      Measurable Business Metrics
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      3-part metric format: Value, Label, and Qualitative Note.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addMetric}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-xs font-mono2 text-[#00F2FE] hover:bg-[#2E9BFF]/20"
                  >
                    <Plus size={14} /> Add Metric
                  </button>
                </div>

                <div className="space-y-3">
                  {form.metrics.map(([val, label, note], idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-[#080E1A]">
                      <input
                        type="text"
                        placeholder="Value (e.g. -75%, 10x, $45k)"
                        value={val}
                        onChange={(e) => updateMetric(idx, 0, e.target.value)}
                        className="w-1/4 rounded-xl border border-[#2E9BFF]/30 bg-[#03060C] px-3 py-2 text-xs font-mono2 font-bold text-[#00F2FE] focus:border-[#00F2FE] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Label (e.g. teacher prep time)"
                        value={label}
                        onChange={(e) => updateMetric(idx, 1, e.target.value)}
                        className="w-1/3 rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs font-semibold text-white focus:border-[#00F2FE] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Detail Note (e.g. saving 15+ hours weekly)"
                        value={note || ""}
                        onChange={(e) => updateMetric(idx, 2, e.target.value)}
                        className="flex-1 rounded-xl border border-white/10 bg-[#03060C] px-3 py-2 text-xs text-slate-400 focus:border-[#00F2FE] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeMetric(idx)}
                        className="p-2 text-slate-500 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Client Testimonial Quote */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
                <span className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                  Client Testimonial Quote (Optional)
                </span>
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                    Quote Statement
                  </label>
                  <textarea
                    rows={3}
                    value={form.quote.text}
                    onChange={(e) => setForm({ ...form, quote: { ...form.quote, text: e.target.value } })}
                    placeholder="e.g. Cortenex turned our biggest operational bottleneck into our competitive advantage..."
                    className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                      Author Full Name
                    </label>
                    <input
                      type="text"
                      value={form.quote.name}
                      onChange={(e) => setForm({ ...form, quote: { ...form.quote, name: e.target.value } })}
                      placeholder="e.g. Dr. Hamza Siddiqui"
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                      Author Role / Title
                    </label>
                    <input
                      type="text"
                      value={form.quote.role}
                      onChange={(e) => setForm({ ...form, quote: { ...form.quote, role: e.target.value } })}
                      placeholder="e.g. Dean of Academic Affairs"
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 5: LINKS, GALLERY & VISIBILITY */}
          {/* ========================================================================= */}
          {activeTab === "links" && (
            <div className="space-y-6">
              {/* External URLs */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
                <span className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                  External Artifacts & Links
                </span>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                      Live Production URL
                    </label>
                    <input
                      type="url"
                      value={form.live_url}
                      onChange={(e) => setForm({ ...form, live_url: e.target.value })}
                      placeholder="https://app.educhain.ai"
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                      Sandbox Demo URL
                    </label>
                    <input
                      type="url"
                      value={form.demo_url}
                      onChange={(e) => setForm({ ...form, demo_url: e.target.value })}
                      placeholder="https://demo.cortenexai.com/educhain"
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-400 mb-1">
                      GitHub Repository URL
                    </label>
                    <input
                      type="url"
                      value={form.github_url}
                      onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                      placeholder="https://github.com/cortenex/..."
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Screenshots Gallery Repeater */}
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#03070E] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                      Screenshots & Visual Artifacts Gallery
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Add URLs to UI captures, flowcharts, or architecture diagrams.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addScreenshot}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-xs font-mono2 text-[#00F2FE] hover:bg-[#2E9BFF]/20"
                  >
                    <Plus size={14} /> Add Image
                  </button>
                </div>

                <div className="space-y-3">
                  {form.screenshots.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-[#080E1A]">
                      <input
                        type="url"
                        placeholder="Image URL (https://...)"
                        value={item.url}
                        onChange={(e) => updateScreenshot(idx, "url", e.target.value)}
                        className="flex-1 rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-xs text-white focus:border-[#00F2FE] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Caption (e.g. Ingestion Pipeline Dashboard)"
                        value={item.caption}
                        onChange={(e) => updateScreenshot(idx, "caption", e.target.value)}
                        className="flex-1 rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-xs text-slate-300 focus:border-[#00F2FE] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeScreenshot(idx)}
                        className="p-2 text-slate-500 hover:text-red-400 shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                  {form.screenshots.length === 0 && (
                    <div className="text-xs text-slate-500 italic py-2">No gallery screenshots added.</div>
                  )}
                </div>
              </div>

              {/* Display Order & Visibility */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1">
                    Display Order Index
                  </label>
                  <input
                    type="number"
                    value={form.display_order}
                    onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value) || 0 })}
                    className="w-32 rounded-xl border border-white/10 bg-[#03060C] px-4 py-2 text-xs text-white focus:border-[#00F2FE] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Lower numbers appear first in the portfolio list.</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 6: SEO & SOCIAL METADATA */}
          {/* ========================================================================= */}
          {activeTab === "seo" && (
            <div className="space-y-6">
              {/* Information Banner */}
              <div className="rounded-2xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/5 p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                  <Globe size={18} className="text-[#00F2FE]" />
                  <span>Case Study Search & Social Optimization</span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Customize the exact search engine title, meta description, and social sharing cards for this project. If left empty, Cortenex AI automatically defaults to the project title, summary, and cover image.
                </p>
              </div>

              {/* Core SEO Meta Fields */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                    Search Engine Tags
                  </span>
                  <span className="text-[11px] font-mono2 text-slate-500">
                    Target: Google / Bing / Yahoo
                  </span>
                </div>

                {/* SEO Title */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                      SEO Title
                    </label>
                    <span className={`text-[11px] font-mono2 ${(form.seo_title || "").length > 60 ? "text-amber-400" : "text-slate-500"}`}>
                      {(form.seo_title || "").length} / 60 chars
                    </span>
                  </div>
                  <input
                    type="text"
                    value={form.seo_title || ""}
                    onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                    placeholder={`${form.title || "Project"} — Cortenex AI Case Study`}
                    className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Default if empty: <span className="text-slate-400 font-mono2">{form.title ? `${form.title} — Cortenex AI Case Study` : "Project Title — Cortenex AI Case Study"}</span>
                  </p>
                </div>

                {/* Meta Description */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-mono2 uppercase tracking-wider text-slate-300">
                      Meta Description
                    </label>
                    <span className={`text-[11px] font-mono2 ${(form.seo_description || "").length > 160 ? "text-amber-400" : "text-slate-500"}`}>
                      {(form.seo_description || "").length} / 160 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={form.seo_description || ""}
                    onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                    placeholder={form.summary || form.problem || "Production case study summary for this AI engagement..."}
                    className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Default if empty: Uses project summary or problem statement.
                  </p>
                </div>

                {/* Focus Keyword & Canonical URL */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                      Focus Keyword
                    </label>
                    <input
                      type="text"
                      value={form.focus_keyword || ""}
                      onChange={(e) => setForm({ ...form, focus_keyword: e.target.value })}
                      placeholder="e.g. ai logistics automation, machine learning"
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                      Canonical URL
                    </label>
                    <input
                      type="text"
                      value={form.canonical_url || ""}
                      onChange={(e) => setForm({ ...form, canonical_url: e.target.value })}
                      placeholder={`https://cortenexai.com/work/${form.slug || "slug"}`}
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm font-mono2 text-slate-300 placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Robots Indexing Directive */}
                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                    Search Engine Indexing (Robots Meta)
                  </label>
                  <select
                    value={form.robots || "index, follow"}
                    onChange={(e) => setForm({ ...form, robots: e.target.value })}
                    className="w-full sm:w-64 rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-xs text-white focus:border-[#00F2FE] focus:outline-none"
                  >
                    <option value="index, follow">index, follow (Allow in Google search)</option>
                    <option value="noindex, nofollow">noindex, nofollow (Hide from Google)</option>
                  </select>
                </div>
              </div>

              {/* Social / Open Graph Sharing */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-mono2 uppercase tracking-wider text-[#00F2FE]">
                    Social Media & Open Graph
                  </span>
                  <span className="text-[11px] font-mono2 text-slate-500">
                    LinkedIn / Twitter / WhatsApp
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                      Social Card Title (og:title)
                    </label>
                    <input
                      type="text"
                      value={form.og_title || ""}
                      onChange={(e) => setForm({ ...form, og_title: e.target.value })}
                      placeholder={form.seo_title || form.title || "Project Title"}
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                      Social Sharing Image URL (og:image)
                    </label>
                    <input
                      type="text"
                      value={form.og_image || ""}
                      onChange={(e) => setForm({ ...form, og_image: e.target.value })}
                      placeholder={form.cover_image_url || form.thumbnail_url || "https://..."}
                      className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono2 uppercase tracking-wider text-slate-300 mb-1.5">
                    Social Card Description (og:description)
                  </label>
                  <textarea
                    rows={2}
                    value={form.og_description || ""}
                    onChange={(e) => setForm({ ...form, og_description: e.target.value })}
                    placeholder={form.seo_description || form.summary || "Summary shown when shared on social platforms..."}
                    className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:border-[#00F2FE] focus:outline-none"
                  />
                </div>
              </div>

              {/* Live Previews */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Google SERP Preview */}
                <div className="rounded-2xl border border-white/10 bg-[#121417] p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                    <span className="text-xs font-mono2 uppercase tracking-wider text-slate-400">
                      Google Search Preview
                    </span>
                    <span className="text-[10px] font-mono2 text-[#00F2FE] bg-[#00F2FE]/10 px-2 py-0.5 rounded">
                      Desktop SERP
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <div className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px] text-white">C</div>
                      <span>https://cortenexai.com › work › {form.slug || "slug"}</span>
                    </div>
                    <div className="text-lg font-medium text-[#8ab4f8] hover:underline cursor-pointer leading-snug">
                      {form.seo_title || (form.title ? `${form.title} — Cortenex AI Case Study` : "Project Title — Cortenex AI Case Study")}
                    </div>
                    <div className="text-xs text-[#bdc1c6] leading-relaxed line-clamp-2">
                      {form.seo_description || form.summary || form.problem || "Explore this production AI case study by Cortenex AI with measured business results, system architecture, and tech stack."}
                    </div>
                  </div>
                </div>

                {/* Social Card Preview */}
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1D] p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                    <span className="text-xs font-mono2 uppercase tracking-wider text-slate-400">
                      Social Card Preview
                    </span>
                    <span className="text-[10px] font-mono2 text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                      LinkedIn / Facebook
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050914] overflow-hidden">
                    <div className="aspect-[1.91/1] bg-slate-900 relative flex items-center justify-center text-slate-600 overflow-hidden">
                      {form.og_image || form.cover_image_url || form.thumbnail_url ? (
                        <img
                          src={form.og_image || form.cover_image_url || form.thumbnail_url}
                          alt="Social Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-xs text-slate-500">
                          <ImageIcon size={24} />
                          <span>No social card image set</span>
                        </div>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-[11px] font-mono2 uppercase tracking-wider text-slate-400">
                        cortenexai.com
                      </div>
                      <div className="text-sm font-semibold text-white truncate">
                        {form.og_title || form.seo_title || form.title || "Project Title"}
                      </div>
                      <div className="text-xs text-slate-400 line-clamp-2">
                        {form.og_description || form.seo_description || form.summary || "Case study overview."}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="pt-6 border-t border-[#2E9BFF]/15 flex items-center justify-between">
            <div className="text-xs font-mono2 text-slate-500">
              * Click "Save Project" to commit updates.
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/admin/projects"
                className="px-5 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-medium text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(46,155,255,0.3)] transition-all hover:opacity-95 active:scale-95 disabled:opacity-50"
              >
                <Save size={15} />
                <span>{saving ? "Saving..." : isEditing ? "Save Changes" : "Create Case Study"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
