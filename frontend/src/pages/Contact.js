import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Mail, MessageSquare, MapPin, Send, CheckCircle2, ShieldCheck, Zap, ArrowUpRight, AlertCircle } from "lucide-react";
import { Reveal } from "../components/Reveal";
import { API, SOCIAL_LINKS } from "../data/content";
import { SocialIcon } from "../components/SocialIcons";
import SEO from "../components/SEO";
import { trackCroEvent } from "../lib/croTracker";

const NEEDS = [
  "AI Automation",
  "AI Agents & Chatbots",
  "Websites & Web Apps",
  "Custom Software",
  "Generative AI & RAG",
  "Computer Vision",
  "Machine Learning",
  "Other / Custom Scope",
];

const BUDGETS = [
  "Under $15k",
  "$15k – $50k",
  "$50k – $100k",
  "$100k+",
  "To be scoped",
];

const INITIAL_FORM = {
  name: "",
  email: "",
  company: "",
  selectedNeeds: ["AI Automation"],
  need: "AI Automation",
  budget: "To be scoped",
  message: "",
  website: "",
};

const MAX_NEED_LEN = 120;

export default function Contact() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [seoConfig, setSeoConfig] = useState(null);
  const formStartedRef = useRef(false);

  const markFormStarted = () => {
    if (!formStartedRef.current) {
      formStartedRef.current = true;
      trackCroEvent("contact_form_start", "contact-form");
    }
  };

  useEffect(() => {
    let isMounted = true;
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";
    fetch(`${BACKEND_URL}/api/public/seo`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data) {
          setSeoConfig(data);
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

  const set = (k) => (e) => {
    markFormStarted();
    setErrorMsg("");
    setFieldErrors((prev) => (prev[k] ? { ...prev, [k]: "" } : prev));
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };
  const setDirect = (k, v) => {
    markFormStarted();
    setErrorMsg("");
    setFieldErrors((prev) => (prev[k] ? { ...prev, [k]: "" } : prev));
    setForm((f) => ({ ...f, [k]: v }));
  };

  const toggleNeed = (n) => {
    markFormStarted();
    setErrorMsg("");
    setFieldErrors((prev) => (prev.need ? { ...prev, need: "" } : prev));
    setForm((f) => {
      const exists = f.selectedNeeds.includes(n);
      const updated = exists
        ? f.selectedNeeds.filter((item) => item !== n)
        : [...f.selectedNeeds, n];
      const finalNeeds = updated.length > 0 ? updated : [n];
      const joined = finalNeeds.join(", ");
      if (joined.length > MAX_NEED_LEN) {
        toast.info("Maximum service summary length reached (120 chars). Describe additional services in Project details.");
        return f;
      }
      return {
        ...f,
        selectedNeeds: finalNeeds,
        need: joined,
      };
    });
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedCompany = form.company.trim();
    const trimmedMessage = form.message.trim();
    const needValue = (form.need || form.selectedNeeds.join(", ")).trim();

    if (!trimmedName) {
      errors.name = "Please enter your name.";
    } else if (trimmedName.length > 120) {
      errors.name = "Name must be 120 characters or fewer.";
    }

    if (!trimmedEmail) {
      errors.email = "Please enter your work email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (trimmedCompany.length > 160) {
      errors.company = "Company name must be 160 characters or fewer.";
    }

    if (needValue.length > MAX_NEED_LEN) {
      errors.need = "Selected services must be 120 characters or fewer.";
    }

    if (!trimmedMessage) {
      errors.message = "Please describe your project details.";
    } else if (trimmedMessage.length > 4000) {
      errors.message = "Project details must be 4,000 characters or fewer.";
    }

    return errors;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg("");
    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setErrorMsg("Please review the highlighted fields below.");
      return;
    }

    setFieldErrors({});
    const needValue = (form.need || form.selectedNeeds.join(", ")).slice(0, MAX_NEED_LEN);
    setBusy(true);
    try {
      await axios.post(
        `${API}/contact`,
        {
          name: form.name.trim(),
          email: form.email.trim(),
          company: form.company.trim() || null,
          need: needValue,
          budget: form.budget,
          message: form.message.trim(),
          website: form.website,
        },
        { timeout: 45000 }
      );
      setSent(true);
      trackCroEvent("contact_form_submit", "contact-form");
      toast.success("Message sent — an engineer will reply within 24 hours.");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (Array.isArray(detail)) {
        const parsedFields = {};
        const messages = [];
        detail.forEach((d) => {
          const field = Array.isArray(d?.loc) ? d.loc[d.loc.length - 1] : null;
          const cleanMsg =
            field === "email"
              ? "Please enter a valid email address."
              : field === "name"
                ? "Please enter your name (1–120 characters)."
                : field === "message"
                  ? "Please enter project details (1–4,000 characters)."
                  : d?.msg || "Please check this field.";
          if (field && typeof field === "string") {
            parsedFields[field] = cleanMsg;
          }
          messages.push(cleanMsg);
        });
        setFieldErrors(parsedFields);
        const combined = messages[0] || "Please review the highlighted fields.";
        setErrorMsg(combined);
        toast.error(combined);
      } else {
        const msg =
          (typeof detail === "string" ? detail : null) ||
          (err?.code === "ECONNABORTED"
            ? "Server took too long to respond (waking up). Your details are preserved — please click Send again."
            : "Could not submit your message right now. Your details are preserved — please try again or message us on WhatsApp.");
        setErrorMsg(msg);
        toast.error(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-xl border border-[#2E9BFF]/20 bg-[#0B132B]/60 px-4 py-3.5 text-sm text-white placeholder:text-slate-500 transition-all focus:border-[#2E9BFF]/60 focus:outline-none";

  const contactPageSeo = seoConfig?.pages?.contact || {};
  const globalSeo = seoConfig?.global || {};

  const title = contactPageSeo.title || "Contact Cortenex AI — Start Your AI Automation Project";
  const description = contactPageSeo.description || "Get in touch with Cortenex AI. Discuss your AI automation, custom agents, website, or software development project. Receive a technical response from a lead engineer within 24 hours.";
  const canonical = contactPageSeo.canonical || contactPageSeo.canonical_url || "/contact";
  const ogTitle = contactPageSeo.og_title || title;
  const ogDescription = contactPageSeo.og_description || description;
  const ogImage = contactPageSeo.og_image || globalSeo.default_og_image || null;
  const robots = contactPageSeo.robots || "index, follow";

  const schema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "name": title,
    "description": description,
    "url": "https://cortenexai.com/contact",
    "mainEntity": {
      "@type": "ProfessionalService",
      "name": "Cortenex AI",
      "telephone": "+923292275685",
      "email": "hello@cortenexai.com",
      "areaServed": "Global"
    }
  };

  return (
    <main id="main" data-testid="contact-page">
      <SEO
        title={title}
        description={description}
        canonical={canonical}
        ogTitle={ogTitle}
        ogDescription={ogDescription}
        ogUrl="https://cortenexai.com/contact"
        ogImage={ogImage}
        robots={robots}
        schema={schema}
        keywords={contactPageSeo.focus_keyword}
      />
      <section className="relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_circle_at_60%_0%,rgba(46,155,255,0.12),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-3.5 py-1 mb-4">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
              <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                LET'S BUILD TOGETHER
              </span>
            </div>
            <h1 className="max-w-3xl font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
              Tell us what you want to get done
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Share your project details and a senior technical lead, not a salesperson, will reply within 24 hours.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Left Column: Direct Channels & Information */}
            <Reveal delay={0.1}>
              <div className="space-y-4">
                {/* Direct WhatsApp Channel */}
                <a
                  href="https://wa.me/923394092291"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    try {
                      const { trackCroEvent } = require("../lib/croTracker");
                      trackCroEvent("whatsapp_click", "contact-whatsapp-card");
                    } catch { }
                  }}
                  className="bento-card group flex items-center gap-4 rounded-2xl p-6 transition-all duration-300 hover:border-[#00F2FE]/40 hover:bg-[#081226]/80"
                  data-testid="contact-whatsapp-card"
                >
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#00F2FE]/30 bg-[#00F2FE]/10 text-[#00F2FE] transition-transform duration-300 group-hover:scale-105">
                    <MessageSquare size={20} />
                  </span>
                  <div>
                    <div className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-[#00F2FE]">Direct WhatsApp</div>
                    <div className="text-sm sm:text-base font-semibold text-white group-hover:text-[#00F2FE] transition-colors">
                      +92 339 4092291
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">Instant chat & scoping inquiries</div>
                  </div>
                </a>

                {/* Direct Emails */}
                <div className="bento-card flex items-start gap-4 rounded-2xl p-6" data-testid="contact-email-card">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/10 text-[#2E9BFF]">
                    <Mail size={20} />
                  </span>
                  <div>
                    <div className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Direct Emails</div>
                    <div className="mt-1 space-y-1">
                      <a href="mailto:hello@cortenexai.com" className="block text-sm font-semibold text-white hover:text-[#00F2FE] transition-colors">
                        hello@cortenexai.com
                      </a>
                      <a href="mailto:cortenexai@gmail.com" className="block text-sm font-medium text-slate-300 hover:text-[#00F2FE] transition-colors">
                        cortenexai@gmail.com
                      </a>
                    </div>
                  </div>
                </div>

                {/* Operations Hub / Location */}
                <div className="bento-card flex items-center gap-4 rounded-2xl p-6" data-testid="contact-location-card">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/10 text-[#2E9BFF]">
                    <MapPin size={20} />
                  </span>
                  <div>
                    <div className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Operations Hub</div>
                    <div className="text-sm font-semibold text-white">Karachi, Pakistan</div>
                    <div className="text-xs text-slate-400 mt-0.5">Serving clients worldwide · Global remote delivery</div>
                  </div>
                </div>

                {/* Official Social Channels */}
                <div className="bento-card rounded-2xl p-6" data-testid="contact-social-card">
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                      Official Channels
                    </div>
                    <span className="font-mono2 text-[10px] text-[#00F2FE]">Follow our build & updates</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SOCIAL_LINKS.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`contact-social-${item.id}`}
                        aria-label={`Follow Cortenex AI on ${item.name}`}
                        className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 transition-all duration-200 hover:border-[#00F2FE]/40 hover:bg-[#00F2FE]/5 hover:shadow-[0_0_15px_rgba(0,242,254,0.15)] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B132B] text-slate-300 transition-colors group-hover:border-[#00F2FE]/30 group-hover:text-[#00F2FE]">
                            <SocialIcon id={item.id} size={15} />
                          </span>
                          <div className="min-w-0 truncate">
                            <div className="text-xs font-semibold text-white group-hover:text-[#00F2FE] transition-colors truncate">{item.name}</div>
                            <div className="text-[10px] font-mono2 text-slate-400 truncate">{item.handle}</div>
                          </div>
                        </div>
                        <ArrowUpRight size={13} className="shrink-0 ml-1 text-slate-500 transition-transform duration-200 group-hover:text-[#00F2FE] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* What happens next */}
                <div className="bento-card rounded-2xl p-6">
                  <div className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">What happens next</div>
                  <ol className="mt-4 space-y-3 text-sm text-slate-300">
                    {[
                      "We review your requirements and system architecture",
                      "A senior engineer replies within 24 hours",
                      "A discovery session to align on baseline metrics and budget",
                    ].map((s, i) => (
                      <li key={s} className="flex gap-3 items-start">
                        <span className="font-mono2 text-[#00F2FE] font-bold">0{i + 1}</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Enterprise Guarantees */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                  <div className="flex items-center gap-3 text-xs text-slate-300">
                    <ShieldCheck size={18} className="text-[#00F2FE] shrink-0" />
                    <span>NDA & 100% intellectual property protection guaranteed</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-300">
                    <Zap size={18} className="text-[#2E9BFF] shrink-0" />
                    <span>Direct engineering consultation with zero sales pressure</span>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Right Column: Interactive Consultation Form */}
            <Reveal delay={0.18}>
              <div className="bento-card rounded-2xl p-5 sm:p-8 lg:p-10" data-testid="contact-form-card">
                {sent ? (
                  <div className="flex flex-col items-center py-14 text-center" data-testid="contact-success">
                    <CheckCircle2 size={52} className="text-[#00F2FE]" />
                    <h2 className="mt-5 font-display text-2xl font-bold tracking-tight text-white">Message received</h2>
                    <p className="mt-2.5 max-w-sm text-sm text-slate-300">
                      Thanks, {form.name.split(" ")[0] || "there"}! A technical lead will review your requirements and reach out to {form.email} within 24 hours.
                    </p>
                    <button
                      onClick={() => {
                        setSent(false);
                        setErrorMsg("");
                        formStartedRef.current = false;
                        setForm(INITIAL_FORM);
                      }}
                      className="mt-8 rounded-full border border-white/20 bg-white/5 px-7 py-3 text-sm font-semibold text-white transition-all hover:border-white/50 hover:bg-white/10"
                      data-testid="contact-send-another-btn"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submit} noValidate className="space-y-6 pb-4 sm:pb-0" data-testid="contact-form">
                    {/* Honeypot field for bot filtering (non-autofillable name/attributes) */}
                    <input
                      type="text"
                      id="contact_hp_check"
                      name="contact_hp_check"
                      value={form.website}
                      onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                      tabIndex={-1}
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-form-type="other"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "-9999px",
                        width: "1px",
                        height: "1px",
                        opacity: 0,
                        pointerEvents: "none",
                      }}
                    />
                    {errorMsg && (
                      <div
                        role="alert"
                        data-testid="contact-error"
                        className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-200"
                      >
                        <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-400" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-2 block font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Your name *</span>
                        <input
                          required
                          value={form.name}
                          onChange={set("name")}
                          aria-invalid={Boolean(fieldErrors.name)}
                          className={`${inputCls} ${fieldErrors.name ? "border-red-500/60 focus:border-red-400" : ""}`}
                          placeholder="Ali Khan"
                          data-testid="contact-name-input"
                        />
                        {fieldErrors.name && (
                          <span role="alert" className="mt-1.5 block text-xs text-red-300" data-testid="contact-name-error">
                            {fieldErrors.name}
                          </span>
                        )}
                      </label>
                      <label className="block">
                        <span className="mb-2 block font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Work email *</span>
                        <input
                          required
                          type="email"
                          value={form.email}
                          onChange={set("email")}
                          aria-invalid={Boolean(fieldErrors.email)}
                          className={`${inputCls} ${fieldErrors.email ? "border-red-500/60 focus:border-red-400" : ""}`}
                          placeholder="ali@company.com"
                          data-testid="contact-email-input"
                        />
                        {fieldErrors.email && (
                          <span role="alert" className="mt-1.5 block text-xs text-red-300" data-testid="contact-email-error">
                            {fieldErrors.email}
                          </span>
                        )}
                      </label>
                    </div>

                    <label className="block">
                      <span className="mb-2 block font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Company / Organization</span>
                      <input
                        value={form.company}
                        onChange={set("company")}
                        aria-invalid={Boolean(fieldErrors.company)}
                        className={`${inputCls} ${fieldErrors.company ? "border-red-500/60 focus:border-red-400" : ""}`}
                        placeholder="Company name"
                        data-testid="contact-company-input"
                      />
                      {fieldErrors.company && (
                        <span role="alert" className="mt-1.5 block text-xs text-red-300" data-testid="contact-company-error">
                          {fieldErrors.company}
                        </span>
                      )}
                    </label>

                    {/* Interactive Clickable Service Selection Pills (Multi-Select Supported) */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-2.5">
                        <span className="font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                          What do you need?
                        </span>
                        <span className="font-mono2 text-[10px] text-slate-400">
                          (Select all that apply)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Service requirements">
                        {NEEDS.map((n) => {
                          const active = form.selectedNeeds.includes(n);
                          return (
                            <button
                              type="button"
                              key={n}
                              onClick={() => toggleNeed(n)}
                              className={`rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 active:scale-95 ${active
                                  ? "border-[#00F2FE] bg-[#00F2FE]/15 text-[#00F2FE] shadow-[0_0_15px_rgba(0,242,254,0.25)] font-semibold"
                                  : "border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/35 hover:text-white"
                                }`}
                            >
                              {active ? `✓ ${n}` : n}
                            </button>
                          );
                        })}
                      </div>
                      {form.selectedNeeds.includes("Other / Custom Scope") && (
                        <p className="mt-2 font-mono2 text-[11px] text-[#00F2FE]">
                          ✓ You can describe your custom scope or specific tools in the project details below.
                        </p>
                      )}
                    </div>

                    {/* Interactive Clickable Budget Selection Pills */}
                    <div>
                      <span className="mb-2.5 block font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                        Indicative project budget
                      </span>
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Project budget">
                        {BUDGETS.map((b) => {
                          const active = form.budget === b;
                          return (
                            <button
                              type="button"
                              key={b}
                              onClick={() => setDirect("budget", b)}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${active
                                  ? "border-white bg-white text-[#03060C] shadow-[0_0_15px_rgba(255,255,255,0.3)] font-semibold"
                                  : "border-white/15 bg-white/[0.03] text-slate-400 hover:border-white/30 hover:text-white"
                                }`}
                            >
                              {b}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block">
                      <span className="mb-2 block font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Project details *</span>
                      <textarea
                        required
                        rows={4}
                        value={form.message}
                        onChange={set("message")}
                        aria-invalid={Boolean(fieldErrors.message)}
                        className={`${inputCls} resize-none ${fieldErrors.message ? "border-red-500/60 focus:border-red-400" : ""}`}
                        placeholder="Briefly describe what you are looking to build, any existing systems you use, and what success looks like."
                        data-testid="contact-message-input"
                      />
                      {fieldErrors.message && (
                        <span role="alert" className="mt-1.5 block text-xs text-red-300" data-testid="contact-message-error">
                          {fieldErrors.message}
                        </span>
                      )}
                    </label>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
                      <button
                        type="submit"
                        disabled={busy}
                        data-testid="contact-submit-btn"
                        className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-[#03060C] shadow-[0_0_25px_rgba(255,255,255,0.3)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_40px_rgba(255,255,255,0.6)] hover:scale-[1.01] active:scale-95 disabled:opacity-50"
                      >
                        {busy ? "Sending…" : "Send message"}
                        <Send size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </button>
                      <p className="text-xs text-slate-400">Strictly confidential · We reply within 24 hours.</p>
                    </div>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}
