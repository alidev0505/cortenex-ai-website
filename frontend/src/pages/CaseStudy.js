import { useRef, useState, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { MaskedLines, Reveal } from "../components/Reveal";
import CtaBanner from "../components/CtaBanner";
import { CASES, VIDEOS } from "../data/content";
import { CASE_DETAILS, slugify } from "../data/caseDetails";
import SEO from "../components/SEO";

function ArchFlow({ stages }) {
  if (!stages || !Array.isArray(stages) || stages.length === 0) return null;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:gap-0" data-testid="architecture-flow">
      {stages.map((stage, i) => {
        const name = Array.isArray(stage) ? stage[0] : (stage.name || stage.title || "");
        const desc = Array.isArray(stage) ? stage[1] : (stage.desc || stage.description || "");
        if (!name && !desc) return null;
        return (
          <div key={name || i} className="contents">
            <Reveal delay={i * 0.1} className="lg:flex-1">
              <div className="bento-card h-full rounded-2xl p-6" data-testid={`arch-stage-${i}`}>
                <div className="font-mono2 text-xs text-[#00F2FE]">{String(i + 1).padStart(2, "0")}</div>
                <h4 className="mt-2.5 font-display text-base font-semibold tracking-tight sm:text-lg">{name}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{desc}</p>
              </div>
            </Reveal>
            {i < stages.length - 1 && (
              <>
                <div className="relative mx-auto h-10 w-px overflow-hidden bg-[#2E9BFF]/15 lg:hidden">
                  <span className="flow-beam-v absolute inset-0" />
                </div>
                <div className="relative hidden w-10 shrink-0 self-center lg:block" aria-hidden="true">
                  <div className="relative h-px overflow-hidden bg-[#2E9BFF]/15">
                    <span className="flow-beam absolute inset-0" />
                  </div>
                  <span
                    className="flow-dot absolute -top-[2.5px] h-[6px] w-[6px] rounded-full bg-[#00F2FE] shadow-[0_0_8px_rgba(0,242,254,0.8)]"
                    style={{ animationDelay: `${i * 0.55}s` }}
                  />
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CaseStudyContent({ base, detail, index, nextProject, slug }) {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start end", "end start"] });
  const videoY = useTransform(scrollYProgress, [0, 1], [-50, 50]);
  const next = nextProject || CASES[(index + 1) % CASES.length];
  const nextSlug = next.slug || slugify(next.title);
  const projectSlug = slug || slugify(base.title);

  const rawChapters = [
    ["01", "The context", detail.story?.context],
    ["02", "The approach", detail.story?.approach],
    ["03", "The outcome", detail.story?.outcome],
  ];
  const chapters = rawChapters.filter(([, , text]) => text && typeof text === "string" && text.trim().length > 0);

  const pageTitle = base.seo_title || base.seoTitle || `${base.title} — Cortenex AI Case Study`;
  const pageDescription =
    base.seo_description ||
    base.seoDescription ||
    base.summary ||
    detail.story?.outcome ||
    (base.built ? `${base.built} Measured results and production architecture.` : base.problem) ||
    `Production case study: ${base.title} by Cortenex AI for ${base.client}.`;
  const canonicalUrl = base.canonical_url || base.canonicalUrl || `/work/${projectSlug}`;
  const socialImage =
    base.og_image ||
    base.ogImage ||
    base.cover_image_url ||
    base.coverImageUrl ||
    (detail.screenshots && detail.screenshots[0]?.url) ||
    null;
  const robots = base.robots || "index, follow";

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://cortenexai.com"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Work",
          "item": "https://cortenexai.com/work"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": base.title,
          "item": `https://cortenexai.com/work/${projectSlug}`
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "headline": base.title,
      "description": pageDescription,
      "image": socialImage ? (socialImage.startsWith("http") ? socialImage : `https://cortenexai.com${socialImage}`) : "https://cortenexai.com/android-chrome-512x512.png",
      "author": {
        "@type": "Organization",
        "name": "Cortenex AI",
        "url": "https://cortenexai.com"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Cortenex AI",
        "logo": {
          "@type": "ImageObject",
          "url": "https://cortenexai.com/android-chrome-512x512.png"
        }
      },
      "mainEntityOfPage": `https://cortenexai.com/work/${projectSlug}`
    }
  ];

  return (
    <main id="main" data-testid="case-study-page">
      <SEO
        title={pageTitle}
        description={pageDescription}
        canonical={canonicalUrl}
        ogTitle={base.og_title || base.ogTitle || pageTitle}
        ogDescription={base.og_description || base.ogDescription || pageDescription}
        ogUrl={`https://cortenexai.com${canonicalUrl}`}
        ogImage={socialImage}
        twitterTitle={base.og_title || base.ogTitle || pageTitle}
        twitterDescription={base.og_description || base.ogDescription || pageDescription}
        twitterImage={socialImage}
        robots={robots}
        schema={schema}
        keywords={base.focus_keyword || base.focusKeyword}
      />
      <section className="relative overflow-hidden pt-28 pb-12 sm:pt-36 sm:pb-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_circle_at_60%_0%,rgba(46,155,255,0.12),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <Link to="/work" className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition-colors hover:text-white" data-testid="case-back-link">
              <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-1" />
              All case studies
            </Link>
          </motion.div>
          <MaskedLines
            className="mt-6 sm:mt-8 max-w-4xl font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight"
            lines={[base.title]}
          />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap gap-2 items-center"
            data-testid="case-meta"
          >
            {[["Client", base.client], ["Timeline", detail.duration], ["Team", detail.team]].map(([k, v]) => (
              v ? (
                <span key={k} className="rounded-full border border-[#2E9BFF]/20 bg-[#2E9BFF]/5 px-4 py-2 text-xs text-slate-300">
                  <span className="font-mono2 uppercase tracking-[0.14em] text-slate-500">{k} · </span>{v}
                </span>
              ) : null
            ))}
            {detail.live_url && (
              <a href={detail.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#00F2FE]/40 bg-[#00F2FE]/10 px-4 py-2 text-xs text-[#00F2FE] hover:bg-[#00F2FE]/20 transition-colors">
                Live Production <ArrowUpRight size={13} />
              </a>
            )}
            {detail.github_url && (
              <a href={detail.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-slate-300 hover:text-white transition-colors">
                Source Code <ArrowUpRight size={13} />
              </a>
            )}
          </motion.div>
        </div>
      </section>

      <section ref={heroRef} className="relative pb-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <div className="clipped-frame relative overflow-hidden border border-[#2E9BFF]/25 bg-[#080E1A]/80 shadow-[0_0_50px_rgba(46,155,255,0.12)]" data-testid="case-hero-frame">
              {base.loomUrl ? (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] bg-[#03060C] flex items-center justify-center">
                  <iframe
                    src={base.loomUrl.replace("/share/", "/embed/")}
                    title={base.title}
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                  <div className="pointer-events-none absolute top-4 right-4 z-20 hidden sm:flex items-center gap-2 rounded-full border border-white/20 bg-[#03060C]/80 px-3.5 py-1 text-xs text-white backdrop-blur">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                    <span className="font-mono2 text-[10px] uppercase tracking-wider text-[#00F2FE]">LIVE DEMO WALKTHROUGH</span>
                  </div>
                </div>
              ) : base.coverImageUrl ? (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] bg-[#03060C] flex items-center justify-center overflow-hidden">
                  <img src={base.coverImageUrl} alt={base.title} className="w-full h-full object-cover opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#03060C]/80 via-transparent to-[#03060C]/10" />
                  <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-[#00F2FE]/30 bg-[#03060C]/70 px-3 py-1.5 backdrop-blur">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                    <span className="font-mono2 text-[11px] tracking-wider text-[#00F2FE]">SYSTEM IN PRODUCTION</span>
                  </div>
                </div>
              ) : (
                <>
                  <motion.video
                    style={{ y: videoY }}
                    src={VIDEOS[base.video] || VIDEOS["database"]}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="aspect-[16/9] sm:aspect-[21/9] w-full scale-110 object-cover opacity-80"
                    data-testid="case-hero-video"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#03060C]/80 via-transparent to-[#03060C]/10" />
                  <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-[#00F2FE]/30 bg-[#03060C]/70 px-3 py-1.5 backdrop-blur">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                    <span className="font-mono2 text-[11px] tracking-wider text-[#00F2FE]">SYSTEM IN PRODUCTION</span>
                  </div>
                </>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {chapters.length > 0 && (
        <section className="border-t border-[#2E9BFF]/10 py-20 sm:py-24" data-testid="case-story">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className={`grid gap-10 ${chapters.length === 1 ? 'max-w-2xl' : chapters.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'} lg:gap-8`}>
              {chapters.map(([num, head, text], i) => (
                <Reveal key={num} delay={i * 0.12}>
                  <div className="border-t border-[#2E9BFF]/25 pt-6">
                    <div className="font-mono2 text-xs text-[#2E9BFF]">{num}</div>
                    <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">{head}</h2>
                    <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {detail.architecture && detail.architecture.length > 0 && (
        <section className="border-y border-[#2E9BFF]/10 bg-[#050A14] py-20 sm:py-24" data-testid="case-architecture">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <Reveal>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">How the system flows</h2>
            </Reveal>
            <div className="mt-12">
              <ArchFlow stages={detail.architecture} />
            </div>
            {detail.stack && detail.stack.length > 0 && (
              <Reveal delay={0.2}>
                <div className="mt-10 flex flex-wrap gap-2" data-testid="case-stack">
                  {detail.stack.map((t) => (
                    <span key={t} className="rounded-full border border-[#2E9BFF]/20 bg-[#0B132B]/60 px-3.5 py-1.5 font-mono2 text-[12px] tracking-wider text-slate-300">
                      {t}
                    </span>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {detail.metrics && detail.metrics.length > 0 && (
        <section className="py-20 sm:py-24" data-testid="case-metrics">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <Reveal>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">The numbers</h2>
            </Reveal>
            <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[#2E9BFF]/10 bg-[#2E9BFF]/10 sm:grid-cols-2 lg:grid-cols-4">
              {detail.metrics.map((m, i) => {
                const v = Array.isArray(m) ? m[0] : (m.value ?? m.v ?? "");
                const l = Array.isArray(m) ? m[1] : (m.label ?? m.l ?? "");
                const note = Array.isArray(m) ? m[2] : (m.note ?? "");
                return (
                  <Reveal key={`${l}-${i}`} delay={i * 0.08} className="bg-[#060C18] p-5 sm:p-8" data-testid={`case-metric-${i}`}>
                    <div className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                      {v}
                    </div>
                    <div className="mt-3 text-sm font-semibold text-slate-200">{l}</div>
                    {note ? <div className="mt-1 text-xs text-slate-500">{note}</div> : null}
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {detail.screenshots && detail.screenshots.length > 0 && (
        <section className="border-t border-[#2E9BFF]/10 py-20 sm:py-24" data-testid="case-screenshots">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <Reveal>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">System Visuals & Deliverables</h2>
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {detail.screenshots.map((s, idx) => {
                const url = typeof s === "string" ? s : s.url;
                const caption = typeof s === "string" ? `Preview ${idx + 1}` : (s.caption || `Deliverable preview ${idx + 1}`);
                if (!url) return null;
                return (
                  <Reveal key={idx} delay={idx * 0.1}>
                    <div className="bento-card overflow-hidden rounded-2xl border border-[#2E9BFF]/20">
                      <img src={url} alt={caption} className="w-full h-auto object-cover max-h-[380px]" />
                      <div className="p-4 bg-[#060C18]/90 text-xs text-slate-300 font-mono2">{caption}</div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {detail.quote && detail.quote.text && (
        <section className="border-y border-[#2E9BFF]/10 bg-[#050A14] py-20 sm:py-24" data-testid="case-quote">
          <div className="mx-auto max-w-4xl px-6 sm:px-10">
            <Reveal>
              <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#2E9BFF]/50" fill="currentColor" aria-hidden="true">
                <path d="M10 34c-3 0-6-3-6-8 0-8 6-14 13-16l1 3c-4 2-7 5-7 9h3c3 0 5 2 5 6s-3 6-6 6zm22 0c-3 0-6-3-6-8 0-8 6-14 13-16l1 3c-4 2-7 5-7 9h3c3 0 5 2 5 6s-3 6-6 6z" />
              </svg>
              <blockquote className="mt-6 font-display text-2xl font-medium leading-snug tracking-tight text-slate-100 sm:text-3xl">
                "{detail.quote.text}"
              </blockquote>
              <cite className="mt-6 block text-sm not-italic text-slate-400">
                <span className="font-semibold text-white">{detail.quote.name}</span> — {detail.quote.role}
              </cite>
            </Reveal>
          </div>
        </section>
      )}

      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <Link
              to={`/work/${nextSlug}`}
              className="group block rounded-2xl border border-[#2E9BFF]/15 bg-[#0B132B]/40 p-6 transition-all duration-500 hover:border-[#2E9BFF]/45 hover:bg-[#0B132B]/70 sm:p-10 lg:p-14"
              data-testid="next-case-link"
            >
              <div className="font-mono2 text-[12px] uppercase tracking-[0.2em] text-slate-500">Next case study · {next.label}</div>
              <div className="mt-4 flex items-center justify-between gap-6">
                <span className="font-display text-2xl font-bold tracking-tight transition-colors duration-300 group-hover:text-[#00F2FE] sm:text-4xl">
                  {next.title}
                </span>
                <ArrowUpRight size={32} className="shrink-0 text-[#2E9BFF] transition-transform duration-500 group-hover:translate-x-2 group-hover:-translate-y-2" />
              </div>
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaBanner title="Want a system like this in your business?" text="Start with a discovery call and leave with a clear view of what is possible on your data." cta="Book a discovery call" />
    </main>
  );
}

export default function CaseStudy() {
  const { slug } = useParams();
  const staticIndex = CASES.findIndex((c) => slugify(c.title) === slug);
  const staticDetail = CASE_DETAILS[slug];
  const staticBase = staticIndex !== -1 ? CASES[staticIndex] : null;

  const [projectData, setProjectData] = useState(() => {
    if (staticBase && staticDetail) {
      return {
        base: { ...staticBase, loomUrl: staticBase.loomUrl || staticBase.loom_url },
        detail: staticDetail,
        index: staticIndex,
      };
    }
    return null;
  });
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(!staticBase);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";

    fetch(`${BACKEND_URL}/api/public/projects/${slug}`)
      .then((res) => {
        if (res.status === 404) throw new Error("NOT_FOUND");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        const p = data.project;
        if (p) {
          const dynamicBase = {
            title: p.title,
            client: p.client,
            problem: p.problem,
            built: p.built,
            video: p.video || "database",
            loomUrl: p.loom_url || p.loomUrl,
            label: p.label || `${p.category || "Case Study"} · ${p.industry || "AI"}`,
            coverImageUrl: p.cover_image_url || p.thumbnail_url,
          };
          const dynamicDetail = {
            duration: p.duration || "Production deployment",
            team: p.team || "Cortenex Engineering Team",
            story: p.story || { context: "", approach: "", outcome: "" },
            architecture: p.architecture || [],
            stack: p.stack || [],
            metrics: p.metrics || [],
            quote: p.quote && (p.quote.text || p.quote.name) ? p.quote : null,
            screenshots: p.screenshots || [],
            live_url: p.live_url,
            demo_url: p.demo_url,
            github_url: p.github_url,
          };
          setProjectData({
            base: dynamicBase,
            detail: dynamicDetail,
            index: staticIndex !== -1 ? staticIndex : 0,
            slug: p.slug,
          });
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err.message === "NOT_FOUND") {
          setNotFound(true);
        } else {
          if (!staticBase) {
            setNotFound(true);
          }
          setLoading(false);
        }
      });

    fetch(`${BACKEND_URL}/api/public/projects`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data && Array.isArray(data.projects)) {
          setAllProjects(data.projects);
        }
      })
      .catch(() => { });

    return () => {
      isMounted = false;
    };
  }, [slug, staticBase, staticIndex]);

  if (notFound) {
    return <Navigate to="/work" replace />;
  }

  if (loading || !projectData) {
    return (
      <main id="main" className="min-h-screen pt-36 pb-20 flex items-center justify-center">
        <SEO
          title="Case Study — Cortenex AI"
          canonical={`/work/${slug}`}
        />
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2E9BFF] border-t-transparent" />
          <p className="font-mono2 text-xs uppercase tracking-widest text-slate-400">Loading Case Study...</p>
        </div>
      </main>
    );
  }

  let nextProject = null;
  if (allProjects.length > 0) {
    const curIdx = allProjects.findIndex((p) => p.slug === slug);
    if (curIdx !== -1) {
      nextProject = allProjects[(curIdx + 1) % allProjects.length];
    }
  }

  return (
    <CaseStudyContent
      base={projectData.base}
      detail={projectData.detail}
      index={projectData.index}
      nextProject={nextProject}
      slug={projectData.slug || slug}
    />
  );
}
