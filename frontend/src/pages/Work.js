import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Reveal, EASE } from "../components/Reveal";
import CtaBanner from "../components/CtaBanner";
import { MOTION_BLOCKS, MOTION_VARIANTS, VIDEO_TO_MOTION } from "../components/motion";
import { CASES, VIDEOS } from "../data/content";
import { slugify } from "../data/caseDetails";
import SEO from "../components/SEO";

const FILTERS = ["all", "ecommerce", "education", "real-estate", "logistics", "healthcare", "retail", "finance", "manufacturing", "energy"];

const CASE_MOTION = {
  "alibaba-product-listing-automation-system": "computer-vision",
  "educhain-ai-university-management-system": "tutor-chat",
  "ai-whatsapp-assistant-for-dubai-realtors": "ai-agents",
  "fraud-caught-in-the-first-200-milliseconds": "computer-vision-fraud",
  "defects-spotted-at-line-speed": "computer-vision-factory",
  "warehouse-picks-verified-by-camera": "computer-vision",
  "grid-load-forecast-to-the-quarter-hour": "machine-learning",
  "loan-documents-read-in-minutes-not-days": "generative-ai-finance",
  "shelves-stocked-by-forecast-not-habit": "generative-ai-retail",
  "delivery-times-customers-can-trust": "ai-agents",
  "notes-summarised-before-the-next-patient": "clinical-scribe",
  "a-tutor-for-every-student-after-hours": "tutor-chat",
};

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";

export default function Work() {
  const [filter, setFilter] = useState("all");
  const [allProjects, setAllProjects] = useState(CASES);
  const [seoConfig, setSeoConfig] = useState(null);

  useEffect(() => {
    let isMounted = true;
    fetch(`${BACKEND_URL}/api/public/projects`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (isMounted && data && Array.isArray(data.projects) && data.projects.length > 0) {
          setAllProjects(data.projects);
        }
      })
      .catch((err) => {
        console.warn("Public projects API fallback to static:", err);
      });

    fetch(`${BACKEND_URL}/api/public/seo`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data) {
          setSeoConfig(data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const cases = useMemo(() => {
    return filter === "all"
      ? allProjects
      : allProjects.filter((c) => (c.industry || "").toLowerCase() === filter.toLowerCase());
  }, [filter, allProjects]);

  const workPageSeo = seoConfig?.pages?.work || {};
  const globalSeo = seoConfig?.global || {};

  const title = workPageSeo.title || "Case Studies & Portfolio — AI Automation Projects | Cortenex AI";
  const description = workPageSeo.description || "Explore production case studies from Cortenex AI. Measured results in AI agents, catalog automation, RAG university platforms, clinical scribes, and computer vision systems.";
  const canonical = workPageSeo.canonical_url || "/work";
  const ogTitle = workPageSeo.og_title || title;
  const ogDescription = workPageSeo.og_description || description;
  const ogImage = workPageSeo.og_image || globalSeo.default_og_image || null;
  const robots = workPageSeo.robots || "index, follow";

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": title,
    "description": description,
    "url": "https://cortenexai.com/work",
    "hasPart": allProjects.map((p) => ({
      "@type": "CreativeWork",
      "headline": p.title,
      "url": `https://cortenexai.com/work/${p.slug || slugify(p.title)}`
    }))
  };

  return (
    <main id="main" data-testid="work-page" className="overflow-x-hidden">
      <SEO
        title={title}
        description={description}
        canonical={canonical}
        ogTitle={ogTitle}
        ogDescription={ogDescription}
        ogUrl="https://cortenexai.com/work"
        ogImage={ogImage}
        robots={robots}
        schema={schema}
        keywords={workPageSeo.focus_keyword}
      />
      {/* ── Hero Header ── */}
      <section className="relative overflow-hidden pt-24 pb-8 sm:pt-36 sm:pb-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_circle_at_70%_0%,rgba(46,155,255,0.1),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
          <Reveal>
            <h1 className="max-w-3xl font-display text-2xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight">
              Results we can put a number on
            </h1>
            <p className="mt-4 sm:mt-6 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-lg">
              Sample engagements that show how we frame a problem, what we built, and the metric that proved it worked.
            </p>
          </Reveal>

          {/* ── Filter Pills — horizontally scrollable on mobile ── */}
          <Reveal delay={0.1}>
            <div
              className="mt-7 sm:mt-9 -mx-5 sm:mx-0 px-5 sm:px-0 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0 scrollbar-none"
              role="group"
              aria-label="Filter by industry"
              data-testid="work-filters"
            >
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  data-testid={`filter-${f}`}
                  aria-pressed={filter === f}
                  aria-label={`Filter by ${f === "all" ? "all case studies" : f}`}
                  className={`shrink-0 rounded-full border px-4 py-2 font-mono2 text-[12px] uppercase tracking-[0.14em] transition-all duration-300 active:scale-95 ${filter === f
                      ? "border-white bg-white text-[#03060C] font-bold shadow-[0_0_20px_rgba(255,255,255,0.4)]"
                      : "border-white/15 bg-white/[0.03] text-slate-400 hover:border-white/40 hover:text-white"
                    }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Case Grid ── */}
      <section className="pb-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-10">
          <p className="font-mono2 text-xs tracking-wider text-slate-500 mb-4 sm:mb-6" aria-live="polite" data-testid="work-count">
            {cases.length} PROJECT{cases.length === 1 ? "" : "S"}
          </p>
          <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 w-full min-w-0">
            <AnimatePresence mode="popLayout">
              {cases.map((c) => {
                const projectSlug = c.slug || slugify(c.title);
                return (
                <motion.div
                  layout
                  key={c.id || projectSlug || c.title}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.55, ease: EASE }}
                  className="min-w-0 w-full"
                >
                  <Link
                    to={`/work/${projectSlug}`}
                    className="bento-card group flex h-full flex-col rounded-2xl overflow-hidden w-full"
                    data-testid={`case-${projectSlug}`}
                  >
                    {/* Card thumbnail */}
                    <div className="clipped-frame relative overflow-hidden bg-[#060C18]">
                      {(() => {
                        const mk = CASE_MOTION[projectSlug] ?? VIDEO_TO_MOTION[c.video];
                        const Motion = mk ? (MOTION_VARIANTS[mk] || MOTION_BLOCKS[mk]) : null;
                        if (Motion) {
                          return (
                            <div className="h-[200px] sm:h-[240px] lg:h-[260px] w-full transition-transform duration-700 group-hover:scale-[1.02]">
                              <Motion />
                            </div>
                          );
                        }
                        if (c.cover_image_url || c.thumbnail_url) {
                          return (
                            <div className="relative h-[200px] sm:h-[240px] lg:h-[260px] w-full">
                              <img
                                src={c.cover_image_url || c.thumbnail_url}
                                alt={c.title}
                                className="h-full w-full object-cover opacity-70 transition-all duration-700 group-hover:scale-105 group-hover:opacity-90"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-transparent to-transparent" />
                            </div>
                          );
                        }
                        return (
                          <div className="relative h-[200px] sm:h-[240px] lg:h-[260px] w-full">
                            <video
                              src={VIDEOS[c.video] || VIDEOS["database"]}
                              autoPlay
                              muted
                              loop
                              playsInline
                              className="h-full w-full object-cover opacity-60 transition-all duration-700 group-hover:scale-105 group-hover:opacity-90"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-transparent to-transparent" />
                          </div>
                        );
                      })()}
                    </div>

                    {/* Card body */}
                    <div className="flex flex-1 flex-col p-5 sm:p-6 lg:p-7 min-w-0 overflow-hidden">
                      <div className="mb-2.5">
                        <span className="inline-block rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3 py-1 font-mono2 text-[10px] uppercase tracking-[0.16em] text-[#00F2FE] max-w-full truncate">
                          {c.label || `${c.category || "AI Engineering"} · ${c.industry || "General"}`}
                        </span>
                      </div>
                      <h2 className="font-display text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-white leading-snug break-words">{c.title}</h2>

                      <dl className="mb-5 mt-3 space-y-2 text-sm min-w-0">
                        <div className="min-w-0">
                          <dt className="font-mono2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Client</dt>
                          <dd className="text-slate-300 text-sm truncate">{c.client}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="font-mono2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Problem</dt>
                          <dd className="text-slate-400 text-sm leading-relaxed line-clamp-2 break-words">{c.problem}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="font-mono2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Built</dt>
                          <dd className="text-slate-400 text-sm leading-relaxed line-clamp-2 break-words">{c.built}</dd>
                        </div>
                      </dl>

                      {/* Metrics row */}
                      <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 border-t border-[#2E9BFF]/10 pt-4">
                        {(c.metrics || []).map((m, mIdx) => {
                          const v = Array.isArray(m) ? m[0] : (m.value ?? m.v ?? "");
                          const l = Array.isArray(m) ? m[1] : (m.label ?? m.l ?? "");
                          return (
                            <div key={`${l}-${mIdx}`}>
                              <div className="font-display text-xl sm:text-2xl font-bold text-white">{v}</div>
                              <div className="mt-0.5 text-[11px] text-slate-500 leading-tight max-w-[120px]">{l}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-[#2E9BFF]">
                        Read the full story
                        <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <CtaBanner title="Your project could be the next case study" text="Start with a discovery call and leave with a clear view of what is possible on your data." cta="Book a discovery call" />
    </main>
  );
}
