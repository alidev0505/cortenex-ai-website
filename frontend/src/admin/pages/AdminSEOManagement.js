import React, { useState, useEffect } from "react";
import { 
  Globe, 
  Search, 
  Share2, 
  Save, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  ExternalLink,
  Plus,
  Trash2,
  FileText,
  Sliders,
  Eye
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";

const PAGE_KEYS = [
  { id: "home", label: "Homepage", path: "/" },
  { id: "services", label: "Services", path: "/services" },
  { id: "work", label: "Work / Portfolio", path: "/work" },
  { id: "about", label: "About Us", path: "/about" },
  { id: "contact", label: "Contact", path: "/contact" },
];

export default function AdminSEOManagement() {
  const [activeTab, setActiveTab] = useState("global"); // "global" | "pages"
  const [activePage, setActivePage] = useState("home");
  const [previewTab, setPreviewTab] = useState("google"); // "google" | "social"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [seo, setSeo] = useState({
    global: {
      website_name: "Cortenex AI",
      default_title: "Cortenex AI — AI Automation, Agents & Custom Software | Karachi, Pakistan",
      default_description: "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide. Based in Karachi, Pakistan. Serving clients globally.",
      canonical_domain: "https://cortenexai.com",
      default_og_image: "",
      twitter_card_type: "summary_large_image",
      org_name: "Cortenex AI",
      org_description: "AI automation, AI agents, generative AI, custom software and website development company based in Karachi, Pakistan.",
      org_logo_url: "https://cortenexai.com/favicon.svg",
      social_links: [
        "https://www.linkedin.com/company/cortenex-ai/",
        "https://github.com/aicortenex-cell",
        "https://www.instagram.com/cortenexai/",
        "https://www.threads.com/@cortenexai",
        "https://www.pinterest.com/cortenexai/"
      ]
    },
    pages: {
      home: { title: "", description: "", canonical: "/", focus_keyword: "", og_title: "", og_description: "", og_image: "", robots: "index, follow" },
      services: { title: "", description: "", canonical: "/services", focus_keyword: "", og_title: "", og_description: "", og_image: "", robots: "index, follow" },
      work: { title: "", description: "", canonical: "/work", focus_keyword: "", og_title: "", og_description: "", og_image: "", robots: "index, follow" },
      about: { title: "", description: "", canonical: "/about", focus_keyword: "", og_title: "", og_description: "", og_image: "", robots: "index, follow" },
      contact: { title: "", description: "", canonical: "/contact", focus_keyword: "", og_title: "", og_description: "", og_image: "", robots: "index, follow" },
    }
  });

  const [newSocialLink, setNewSocialLink] = useState("");

  useEffect(() => {
    async function loadSEO() {
      try {
        setLoading(true);
        const res = await adminApi.getSEO();
        if (res?.seo) {
          setSeo(res.seo);
        }
      } catch (err) {
        toast.error("Failed to load SEO settings: " + err.message);
      } finally {
        setLoading(false);
      }
    }
    loadSEO();
  }, []);

  const handleGlobalChange = (field, val) => {
    setSeo((prev) => ({
      ...prev,
      global: {
        ...prev.global,
        [field]: val,
      },
    }));
  };

  const handlePageChange = (pageKey, field, val) => {
    setSeo((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [pageKey]: {
          ...prev.pages?.[pageKey],
          [field]: val,
        },
      },
    }));
  };

  const addSocialLink = () => {
    if (!newSocialLink.trim()) return;
    setSeo((prev) => ({
      ...prev,
      global: {
        ...prev.global,
        social_links: [...(prev.global.social_links || []), newSocialLink.trim()],
      },
    }));
    setNewSocialLink("");
  };

  const removeSocialLink = (idx) => {
    setSeo((prev) => ({
      ...prev,
      global: {
        ...prev.global,
        social_links: prev.global.social_links.filter((_, i) => i !== idx),
      },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await adminApi.updateSEO(seo);
      toast.success("SEO settings saved successfully and live on website!");
    } catch (err) {
      toast.error("Failed to save SEO settings: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-6 w-6 animate-spin text-[#2E9BFF]" />
          <span className="font-mono2 text-xs uppercase tracking-wider text-slate-400">Loading SEO Configuration...</span>
        </div>
      </div>
    );
  }

  // Previews Computation
  const currentPageSEO = seo.pages?.[activePage] || {};
  const previewTitle = currentPageSEO.title || seo.global.default_title;
  const previewDesc = currentPageSEO.description || seo.global.default_description;
  const previewCanonical = currentPageSEO.canonical 
    ? (currentPageSEO.canonical.startsWith("http") ? currentPageSEO.canonical : `${seo.global.canonical_domain}${currentPageSEO.canonical}`)
    : `${seo.global.canonical_domain}/${activePage === "home" ? "" : activePage}`;
  const previewOgTitle = currentPageSEO.og_title || previewTitle;
  const previewOgDesc = currentPageSEO.og_description || previewDesc;
  const previewOgImage = currentPageSEO.og_image || seo.global.default_og_image;

  // Title character status
  const titleLen = previewTitle.length;
  const titleStatus = titleLen === 0 ? "empty" : titleLen < 40 ? "short" : titleLen <= 60 ? "optimal" : "long";

  // Description character status
  const descLen = previewDesc.length;
  const descStatus = descLen === 0 ? "empty" : descLen < 110 ? "short" : descLen <= 165 ? "optimal" : "long";

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono2 text-[#00F2FE] uppercase tracking-wider">
            <Globe size={14} /> Search Engine Optimization
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            SEO & Metadata Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Control search ranking metadata, social sharing cards, canonical tags, and indexing across your public website.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2E9BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#2E9BFF]/20 hover:bg-[#57B0FF] transition-all disabled:opacity-50"
        >
          {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? "Saving Changes..." : "Save SEO Settings"}
        </button>
      </div>

      {/* ── Navigation Tabs ── */}
      <div className="flex border-b border-[#2E9BFF]/15 gap-4">
        <button
          onClick={() => setActiveTab("global")}
          className={`flex items-center gap-2 pb-3.5 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === "global"
              ? "border-[#00F2FE] text-white"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sliders size={16} /> Global Website Settings
        </button>
        <button
          onClick={() => setActiveTab("pages")}
          className={`flex items-center gap-2 pb-3.5 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === "pages"
              ? "border-[#00F2FE] text-white"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <FileText size={16} /> Page-Level SEO
        </button>
      </div>

      {/* ── Main Layout: Controls Left, Live Preview Right ── */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Forms */}
        <div className="lg:col-span-7 space-y-6">
          {activeTab === "global" && (
            <div className="rounded-2xl border border-[#2E9BFF]/15 bg-[#080E1A] p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Sliders size={18} className="text-[#00F2FE]" /> Core Global Settings
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                    Website Name
                  </label>
                  <input
                    type="text"
                    value={seo.global.website_name || ""}
                    onChange={(e) => handleGlobalChange("website_name", e.target.value)}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    placeholder="e.g. Cortenex AI"
                  />
                </div>

                <div>
                  <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                    Canonical Domain
                  </label>
                  <input
                    type="text"
                    value={seo.global.canonical_domain || ""}
                    onChange={(e) => handleGlobalChange("canonical_domain", e.target.value)}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    placeholder="https://cortenexai.com"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                  Default SEO Title
                </label>
                <input
                  type="text"
                  value={seo.global.default_title || ""}
                  onChange={(e) => handleGlobalChange("default_title", e.target.value)}
                  className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                  Default Meta Description
                </label>
                <textarea
                  rows={3}
                  value={seo.global.default_description || ""}
                  onChange={(e) => handleGlobalChange("default_description", e.target.value)}
                  className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                    Default OG Image URL (1200×630)
                  </label>
                  <input
                    type="text"
                    value={seo.global.default_og_image || ""}
                    onChange={(e) => handleGlobalChange("default_og_image", e.target.value)}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    placeholder="https://cortenexai.com/og-image.png"
                  />
                </div>

                <div>
                  <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                    Twitter Card Format
                  </label>
                  <select
                    value={seo.global.twitter_card_type || "summary_large_image"}
                    onChange={(e) => handleGlobalChange("twitter_card_type", e.target.value)}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                  >
                    <option value="summary_large_image">summary_large_image (Recommended)</option>
                    <option value="summary">summary (Small thumbnail)</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-[#2E9BFF]/15 pt-5 space-y-4">
                <h3 className="font-display text-sm font-semibold text-white">Schema.org Organization Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                      Legal / Brand Name
                    </label>
                    <input
                      type="text"
                      value={seo.global.org_name || ""}
                      onChange={(e) => handleGlobalChange("org_name", e.target.value)}
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                      Logo URL
                    </label>
                    <input
                      type="text"
                      value={seo.global.org_logo_url || ""}
                      onChange={(e) => handleGlobalChange("org_logo_url", e.target.value)}
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Social Profiles */}
                <div>
                  <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-2">
                    Verified Social Media Profiles (sameAs)
                  </label>
                  <div className="space-y-2 mb-3">
                    {(seo.global.social_links || []).map((link, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={link}
                          readOnly
                          className="flex-1 rounded-xl border border-[#2E9BFF]/10 bg-[#060C18] px-3.5 py-2 text-xs text-slate-300 font-mono2 truncate"
                        />
                        <button
                          type="button"
                          onClick={() => removeSocialLink(idx)}
                          className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newSocialLink}
                      onChange={(e) => setNewSocialLink(e.target.value)}
                      placeholder="Add URL: https://linkedin.com/company/..."
                      className="flex-1 rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-3.5 py-2 text-xs text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addSocialLink}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3.5 py-2 text-xs font-semibold text-[#00F2FE] hover:bg-[#2E9BFF]/20"
                    >
                      <Plus size={14} /> Add
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "pages" && (
            <div className="space-y-5">
              {/* Page Sub-Tabs */}
              <div className="flex flex-wrap gap-2">
                {PAGE_KEYS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActivePage(p.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold font-mono2 uppercase tracking-wider transition-all ${
                      activePage === p.id
                        ? "bg-[#2E9BFF] text-white shadow-md shadow-[#2E9BFF]/20"
                        : "border border-[#2E9BFF]/15 bg-[#080E1A] text-slate-400 hover:text-white"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Page Details Form */}
              <div className="rounded-2xl border border-[#2E9BFF]/15 bg-[#080E1A] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#2E9BFF]/15 pb-4">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Editing: {PAGE_KEYS.find((p) => p.id === activePage)?.label}
                    </h3>
                    <p className="font-mono2 text-xs text-[#00F2FE]">
                      Route: {PAGE_KEYS.find((p) => p.id === activePage)?.path}
                    </p>
                  </div>

                  {/* Indexing status toggle */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-mono2">Search Indexing:</span>
                    <select
                      value={currentPageSEO.robots || "index, follow"}
                      onChange={(e) => handlePageChange(activePage, "robots", e.target.value)}
                      className="rounded-lg border border-[#2E9BFF]/30 bg-[#0B132B] px-3 py-1 text-xs text-white"
                    >
                      <option value="index, follow">Index, Follow</option>
                      <option value="noindex, follow">Noindex (Hidden from Search)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-mono2 text-xs uppercase tracking-wider text-slate-400">
                      SEO Page Title
                    </label>
                    <span className={`text-[11px] font-mono2 ${titleStatus === 'optimal' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {titleLen}/60 chars ({titleStatus})
                    </span>
                  </div>
                  <input
                    type="text"
                    value={currentPageSEO.title || ""}
                    onChange={(e) => handlePageChange(activePage, "title", e.target.value)}
                    placeholder={`Default: ${seo.global.default_title}`}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-mono2 text-xs uppercase tracking-wider text-slate-400">
                      Meta Description
                    </label>
                    <span className={`text-[11px] font-mono2 ${descStatus === 'optimal' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {descLen}/160 chars ({descStatus})
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={currentPageSEO.description || ""}
                    onChange={(e) => handlePageChange(activePage, "description", e.target.value)}
                    placeholder={`Default: ${seo.global.default_description}`}
                    className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-1.5">
                      Focus Keyword
                    </label>
                    <input
                      type="text"
                      value={currentPageSEO.focus_keyword || ""}
                      onChange={(e) => handlePageChange(activePage, "focus_keyword", e.target.value)}
                      placeholder="e.g. AI automation services"
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-1.5">
                      Canonical Path
                    </label>
                    <input
                      type="text"
                      value={currentPageSEO.canonical || ""}
                      onChange={(e) => handlePageChange(activePage, "canonical", e.target.value)}
                      placeholder={`e.g. ${PAGE_KEYS.find((p) => p.id === activePage)?.path}`}
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-[#2E9BFF]/15 pt-5 space-y-4">
                  <h4 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                    <Share2 size={16} className="text-[#00F2FE]" /> Social Sharing Customization (Optional)
                  </h4>
                  
                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-1.5">
                      Open Graph Title
                    </label>
                    <input
                      type="text"
                      value={currentPageSEO.og_title || ""}
                      onChange={(e) => handlePageChange(activePage, "og_title", e.target.value)}
                      placeholder="Defaults to SEO title if blank"
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono2 text-xs uppercase tracking-wider text-slate-400 mb-1.5">
                      Social Sharing Image URL
                    </label>
                    <input
                      type="text"
                      value={currentPageSEO.og_image || ""}
                      onChange={(e) => handlePageChange(activePage, "og_image", e.target.value)}
                      placeholder="https://cortenexai.com/images/banner.png"
                      className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white focus:border-[#2E9BFF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Interactive Real-Time Previews & Quality Checks */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#2E9BFF]/15 bg-[#080E1A] p-6 space-y-4 sticky top-6">
            <div className="flex items-center justify-between border-b border-[#2E9BFF]/15 pb-3">
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Eye size={16} className="text-[#00F2FE]" /> Live SERP & Social Preview
              </h3>
              <div className="flex rounded-lg border border-[#2E9BFF]/20 p-0.5 bg-[#0B132B]">
                <button
                  type="button"
                  onClick={() => setPreviewTab("google")}
                  className={`px-3 py-1 text-xs rounded-md font-mono2 transition-all ${
                    previewTab === "google" ? "bg-[#2E9BFF] text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Google SERP
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("social")}
                  className={`px-3 py-1 text-xs rounded-md font-mono2 transition-all ${
                    previewTab === "social" ? "bg-[#2E9BFF] text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Social Card
                </button>
              </div>
            </div>

            {/* Google Preview */}
            {previewTab === "google" && (
              <div className="rounded-xl border border-slate-700 bg-white p-4 text-[#1a0dab] font-sans shadow-sm">
                <div className="flex items-center gap-2 text-xs text-[#202124] mb-1">
                  <div className="h-5 w-5 rounded-full bg-slate-900 flex items-center justify-center text-[10px] text-white font-bold">
                    CA
                  </div>
                  <div>
                    <div className="text-[12px] text-[#202124] font-medium leading-none">Cortenex AI</div>
                    <div className="text-[11px] text-[#4d5156] leading-none mt-0.5 truncate max-w-[280px]">
                      {previewCanonical}
                    </div>
                  </div>
                </div>
                <div className="text-base text-[#1a0dab] font-medium hover:underline cursor-pointer leading-snug line-clamp-1">
                  {previewTitle}
                </div>
                <div className="text-xs text-[#4d5156] mt-1 leading-relaxed line-clamp-2">
                  {previewDesc}
                </div>
              </div>
            )}

            {/* Social Sharing Preview */}
            {previewTab === "social" && (
              <div className="rounded-xl border border-slate-700 bg-[#18191a] overflow-hidden text-slate-100 font-sans shadow-sm">
                <div className="aspect-[1.91/1] bg-[#0c1220] flex items-center justify-center relative overflow-hidden">
                  {previewOgImage ? (
                    <img src={previewOgImage} alt="Social Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center text-slate-500">
                      <Share2 size={32} className="mb-2 text-[#2E9BFF]" />
                      <span className="font-mono2 text-xs">No OG Image Specified</span>
                      <span className="text-[11px] text-slate-600 mt-1">Recommended: 1200×630px</span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-[#242526]">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-mono2 truncate">
                    {seo.global.canonical_domain.replace("https://", "")}
                  </div>
                  <div className="text-sm font-semibold text-slate-100 leading-snug mt-1 line-clamp-1">
                    {previewOgTitle}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                    {previewOgDesc}
                  </div>
                </div>
              </div>
            )}

            {/* SEO Quality Assessment */}
            <div className="border-t border-[#2E9BFF]/15 pt-4 space-y-2">
              <div className="text-xs font-mono2 uppercase tracking-wider text-slate-400">
                SEO Quality Diagnostics
              </div>
              
              <div className="flex items-center gap-2 text-xs">
                {titleStatus === "optimal" ? (
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                )}
                <span className="text-slate-300">
                  Title length: {titleLen} chars ({titleStatus === "optimal" ? "Good length" : titleStatus === "short" ? "A bit short" : "May be truncated in SERPs"})
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {descStatus === "optimal" ? (
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                )}
                <span className="text-slate-300">
                  Description length: {descLen} chars ({descStatus === "optimal" ? "Optimal length" : descStatus === "short" ? "Consider adding more detail" : "May be truncated"})
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {previewOgImage ? (
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                )}
                <span className="text-slate-300">
                  {previewOgImage ? "Social card image configured" : "No social card image set"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

