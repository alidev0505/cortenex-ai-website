import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  Bot,
  Eye,
  Plus,
  Trash2,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";

const TABS = [
  { id: "entity", label: "Brand & Entity" },
  { id: "schema", label: "Structured Data" },
  { id: "llms", label: "llms.txt" },
  { id: "crawlers", label: "AI Crawlers" },
  { id: "visibility", label: "AI Visibility Log" },
];

export default function AdminGeo() {
  const [activeTab, setActiveTab] = useState("entity");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [geo, setGeo] = useState(null);
  const [entity, setEntity] = useState(null);
  const [llmsAuto, setLlmsAuto] = useState(true);
  const [llmsCustom, setLlmsCustom] = useState("");
  const [crawlerMap, setCrawlerMap] = useState({});

  const [visChecks, setVisChecks] = useState([]);
  const [visSummary, setVisSummary] = useState({});
  const [visForm, setVisForm] = useState({
    prompt: "",
    platform: "ChatGPT",
    brand_mentioned: false,
    brand_cited: false,
    cited_url: "",
    prominence: "none",
    accuracy: "accurate",
    sentiment: "neutral",
    notes: "",
  });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [dash, vis] = await Promise.all([
        adminApi.getGeoDashboard(),
        adminApi.listGeoVisibility(),
      ]);
      setGeo(dash);
      setEntity(dash.entity);
      setLlmsAuto(dash.llms_txt?.auto_generate ?? true);
      setLlmsCustom(dash.llms_txt?.custom_content || "");
      const cmap = {};
      (dash.crawlers || []).forEach((c) => {
        cmap[c.bot] = c.status;
      });
      setCrawlerMap(cmap);
      setVisChecks(vis.checks || []);
      setVisSummary(vis.summary_by_platform || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveEntity = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminApi.updateGeoEntity(entity);
      toast.success("Brand entity knowledge saved");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLlms = async () => {
    try {
      setSaving(true);
      await adminApi.updateGeoLlmsTxt({ auto_generate: llmsAuto, custom_content: llmsCustom });
      toast.success("llms.txt configuration saved");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCrawlers = async () => {
    try {
      setSaving(true);
      await adminApi.updateGeoCrawlers(crawlerMap);
      toast.success("AI crawler rules updated in /robots.txt");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddVisCheck = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminApi.createGeoVisibility(visForm);
      toast.success("Visibility check logged");
      setVisForm({
        prompt: "",
        platform: "ChatGPT",
        brand_mentioned: false,
        brand_cited: false,
        cited_url: "",
        prominence: "none",
        accuracy: "accurate",
        sentiment: "neutral",
        notes: "",
      });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVis = async (id) => {
    try {
      await adminApi.deleteGeoVisibility(id);
      toast.success("Entry removed");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <RefreshCw className="animate-spin text-[#2E9BFF]" size={24} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center">
        <p className="text-sm text-red-300">{error}</p>
        <button onClick={load} className="mt-3 px-4 py-2 rounded-xl bg-[#2E9BFF]/20 text-xs text-white">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[#00F2FE]" />
          <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
            Search & Growth · GEO
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Generative Engine Optimization
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Manage Cortenex AI's entity clarity, structured data, <code className="text-[#00F2FE]">/llms.txt</code>, AI crawler access, and manual visibility checks.
        </p>
      </div>

      {/* Honest Disclaimer */}
      <div className="rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/5 p-4 flex items-start gap-3 text-xs text-slate-300">
        <Info size={16} className="text-[#00F2FE] shrink-0 mt-0.5" />
        <span>{geo?.disclaimer}</span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-mono2 uppercase tracking-wider transition-all ${
              activeTab === t.id
                ? "bg-[#2E9BFF]/20 text-white border border-[#2E9BFF]/40"
                : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BRAND & ENTITY */}
      {activeTab === "entity" && entity && (
        <form onSubmit={handleSaveEntity} className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-5">
          {!entity.phone_mismatch_confirmed && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-200 space-y-2">
                <div className="font-semibold">Phone / WhatsApp Mismatch Flagged for Confirmation</div>
                <p>{entity.phone_mismatch_note}</p>
                <label className="inline-flex items-center gap-2 cursor-pointer text-white">
                  <input
                    type="checkbox"
                    checked={Boolean(entity.phone_mismatch_confirmed)}
                    onChange={(e) => setEntity({ ...entity, phone_mismatch_confirmed: e.target.checked })}
                  />
                  <span>I have verified the official phone & WhatsApp numbers below</span>
                </label>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Business Name</label>
              <input
                type="text"
                required
                value={entity.business_name || ""}
                onChange={(e) => setEntity({ ...entity, business_name: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Organization Schema Type</label>
              <select
                value={entity.organization_type || "ProfessionalService"}
                onChange={(e) => setEntity({ ...entity, organization_type: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              >
                <option value="ProfessionalService">ProfessionalService</option>
                <option value="Organization">Organization</option>
                <option value="Corporation">Corporation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Website URL</label>
              <input
                type="url"
                required
                value={entity.website_url || ""}
                onChange={(e) => setEntity({ ...entity, website_url: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Official Email</label>
              <input
                type="email"
                required
                value={entity.official_email || ""}
                onChange={(e) => setEntity({ ...entity, official_email: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Primary Phone (Schema)</label>
              <input
                type="text"
                value={entity.phone || ""}
                onChange={(e) => setEntity({ ...entity, phone: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">WhatsApp Number</label>
              <input
                type="text"
                value={entity.whatsapp || ""}
                onChange={(e) => setEntity({ ...entity, whatsapp: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Business Description</label>
            <textarea
              rows={3}
              required
              value={entity.business_description || ""}
              onChange={(e) => setEntity({ ...entity, business_description: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Services (one per line)</label>
              <textarea
                rows={4}
                value={(entity.services || []).join("\n")}
                onChange={(e) => setEntity({ ...entity, services: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-xs font-mono2 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Verified Company Facts (one per line)</label>
              <textarea
                rows={4}
                value={(entity.company_facts || []).join("\n")}
                onChange={(e) => setEntity({ ...entity, company_facts: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                className="w-full rounded-xl border border-white/10 bg-[#03060C] px-4 py-2.5 text-xs font-mono2 text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
          >
            <Save size={15} /> {saving ? "Saving..." : "Save Entity Knowledge"}
          </button>
        </form>
      )}

      {/* TAB 2: STRUCTURED DATA */}
      {activeTab === "schema" && (
        <div className="space-y-4">
          {(geo?.schema_warnings || []).length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1 text-xs text-amber-200">
              {geo.schema_warnings.map((w, i) => (
                <div key={i} className="flex items-center gap-2">
                  <AlertTriangle size={14} /> <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {Object.entries(geo?.schemas || {}).map(([key, val]) =>
            val ? (
              <div key={key} className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono2 text-xs uppercase text-[#00F2FE] flex items-center gap-2">
                    <FileCode2 size={15} /> {key} JSON-LD
                  </span>
                  <span className="text-[11px] font-mono2 text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 size={13} /> Valid JSON
                  </span>
                </div>
                <pre className="rounded-xl bg-[#03060C] border border-white/10 p-4 text-xs font-mono2 text-slate-300 overflow-x-auto max-h-64">
                  {JSON.stringify(val, null, 2)}
                </pre>
              </div>
            ) : null
          )}
        </div>
      )}

      {/* TAB 3: LLMS.TXT */}
      {activeTab === "llms" && (
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">/llms.txt Generator</h2>
              <p className="text-xs text-slate-400">Served dynamically at <code className="text-[#00F2FE]">/llms.txt</code> from published services, case studies, and FAQs.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-mono2 text-white cursor-pointer">
              <input
                type="checkbox"
                checked={llmsAuto}
                onChange={(e) => setLlmsAuto(e.target.checked)}
              />
              <span>Auto-generate from CMS</span>
            </label>
          </div>

          {!llmsAuto && (
            <textarea
              rows={12}
              value={llmsCustom}
              onChange={(e) => setLlmsCustom(e.target.value)}
              placeholder="# Cortenex AI..."
              className="w-full rounded-xl border border-white/10 bg-[#03060C] p-4 text-xs font-mono2 text-white"
            />
          )}

          <div>
            <div className="text-xs font-mono2 uppercase text-slate-400 mb-2">Live Output Preview</div>
            <pre className="rounded-xl border border-white/10 bg-[#03060C] p-4 text-xs font-mono2 text-slate-300 whitespace-pre-wrap max-h-80 overflow-y-auto">
              {geo?.llms_txt?.preview}
            </pre>
          </div>

          <button
            onClick={handleSaveLlms}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
          >
            <Save size={15} /> {saving ? "Saving..." : "Save llms.txt Configuration"}
          </button>
        </div>
      )}

      {/* TAB 4: AI CRAWLERS */}
      {activeTab === "crawlers" && (
        <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Bot size={18} className="text-[#00F2FE]" /> AI Crawler Access (robots.txt)
          </h2>
          <div className="divide-y divide-white/10">
            {(geo?.crawlers || []).map((c) => (
              <div key={c.bot} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-mono2 text-sm font-semibold text-white">{c.bot}</div>
                  <div className="text-xs text-slate-400">{c.provider} · {c.purpose}</div>
                </div>
                <select
                  value={crawlerMap[c.bot] || "allow"}
                  onChange={(e) => setCrawlerMap({ ...crawlerMap, [c.bot]: e.target.value })}
                  className="rounded-xl border border-white/15 bg-[#03060C] px-3.5 py-2 text-xs font-mono2 text-white"
                >
                  <option value="allow">Allow</option>
                  <option value="disallow">Disallow</option>
                </select>
              </div>
            ))}
          </div>
          <button
            onClick={handleSaveCrawlers}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
          >
            <Save size={15} /> Save Crawler Rules
          </button>
        </div>
      )}

      {/* TAB 5: MANUAL AI VISIBILITY LOG */}
      {activeTab === "visibility" && (
        <div className="space-y-6">
          {/* Platform Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {["ChatGPT", "Gemini", "Claude", "Perplexity", "Other"].map((plat) => {
              const st = visSummary[plat] || { total: 0, mentioned: 0, cited: 0 };
              return (
                <div key={plat} className="rounded-xl border border-white/10 bg-[#080E1A] p-3.5">
                  <div className="text-xs font-mono2 text-[#00F2FE]">{plat}</div>
                  <div className="text-xl font-bold text-white mt-1">{st.cited}/{st.total}</div>
                  <div className="text-[11px] text-slate-400">Cited ({st.mentioned} mentioned)</div>
                </div>
              );
            })}
          </div>

          {/* Log New Check */}
          <form onSubmit={handleAddVisCheck} className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Eye size={16} className="text-[#00F2FE]" /> Record Manual AI Visibility Check
            </h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Prompt / Query Tested *</label>
                <input
                  type="text"
                  required
                  value={visForm.prompt}
                  onChange={(e) => setVisForm({ ...visForm, prompt: e.target.value })}
                  placeholder="e.g. Top AI automation agencies in Pakistan"
                  className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">AI Platform</label>
                <select
                  value={visForm.platform}
                  onChange={(e) => setVisForm({ ...visForm, platform: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-sm text-white"
                >
                  {["ChatGPT", "Gemini", "Claude", "Perplexity", "Other"].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Cited URL (optional)</label>
                <input
                  type="url"
                  value={visForm.cited_url}
                  onChange={(e) => setVisForm({ ...visForm, cited_url: e.target.value })}
                  placeholder="https://cortenexai.com/..."
                  className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Accuracy</label>
                <select
                  value={visForm.accuracy}
                  onChange={(e) => setVisForm({ ...visForm, accuracy: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-sm text-white"
                >
                  <option value="accurate">Accurate</option>
                  <option value="partial">Partial</option>
                  <option value="inaccurate">Inaccurate</option>
                  <option value="not_applicable">N/A</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1">Sentiment</label>
                <select
                  value={visForm.sentiment}
                  onChange={(e) => setVisForm({ ...visForm, sentiment: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#03060C] px-3.5 py-2 text-sm text-white"
                >
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="negative">Negative</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={visForm.brand_mentioned}
                  onChange={(e) => setVisForm({ ...visForm, brand_mentioned: e.target.checked })}
                />
                <span>Brand Mentioned</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={visForm.brand_cited}
                  onChange={(e) => setVisForm({ ...visForm, brand_cited: e.target.checked })}
                />
                <span>URL Cited</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-black"
            >
              <Plus size={14} /> Log Check
            </button>
          </form>

          {/* History */}
          <div className="rounded-2xl border border-white/10 bg-[#080E1A] overflow-hidden">
            {visChecks.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No manual AI visibility checks recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.02] font-mono2 uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Prompt</th>
                    <th className="px-4 py-3">Mentioned / Cited</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {visChecks.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono2 text-[#00F2FE]">{c.platform}</td>
                      <td className="px-4 py-3 text-white">{c.prompt}</td>
                      <td className="px-4 py-3 text-slate-300">
                        {c.brand_mentioned ? "Mentioned" : "No"} · {c.brand_cited ? "Cited" : "Not cited"}
                      </td>
                      <td className="px-4 py-3 font-mono2 text-slate-400">{(c.tested_at || "").slice(0, 10)}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => handleDeleteVis(c.id)} className="text-slate-400 hover:text-red-400 p-1">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

