import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Zap, Bot, Sparkles, TrendingUp, Eye, Code2, PlayCircle, ShieldCheck } from "lucide-react";
import { MaskedLines, Reveal, EASE } from "../components/Reveal";
import ParticleHero from "../components/ParticleHero";
import NeuralCore from "../components/NeuralCore";
import Marquee from "../components/Marquee";
import ScrollSequence from "../components/ScrollSequence";
import StoryChapter from "../components/StoryChapter";
import CtaBanner from "../components/CtaBanner";
import SEO from "../components/SEO";
import { trackCroEvent } from "../lib/croTracker";
import { MOTION_BLOCKS, MOTION_VARIANTS, VIDEO_TO_MOTION } from "../components/motion";
import { SERVICES, CASES, PROCESS, VIDEOS } from "../data/content";
import { slugify } from "../data/caseDetails";

const SVC_ICONS = [Zap, Bot, Sparkles, TrendingUp, Eye, Code2];

const SPOTLIGHT_MOTION = {
  "alibaba-product-listing-automation-system": "computer-vision",
  "educhain-ai-university-management-system": "tutor-chat",
  "ai-whatsapp-assistant-for-dubai-realtors": "ai-agents",
  "notes-summarised-before-the-next-patient": "clinical-scribe",
};

function Hero() {
  return (
    <section className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-28 sm:pt-32 pb-16" data-testid="hero">
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_45%,rgba(46,155,255,0.08)_0%,transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_50%,rgba(0,242,254,0.06)_0%,transparent_50%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#03060C] to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10 my-auto">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Headline, Subtitle, CTAs & Stats */}
          <div className="lg:col-span-7 xl:col-span-7 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.07] px-3.5 py-1.5 backdrop-blur-md shadow-[0_0_15px_rgba(255,255,255,0.08)]"
            >
              <span className="pulse-dot h-2 w-2 rounded-full bg-white shadow-[0_0_8px_#ffffff]" />
              <span className="font-mono2 text-[11px] sm:text-xs uppercase tracking-[0.22em] text-white font-medium">
                AUTOMATION · INNOVATION · GROWTH
              </span>
            </motion.div>

            <MaskedLines
              delayStart={0.25}
              className="mt-6 font-display text-[1.7rem] sm:text-5xl lg:text-[3.5rem] xl:text-[4rem] font-extrabold leading-[1.12] sm:leading-[1.08] tracking-tight text-white"
              lines={[
                <>AI that ships into</>,
                <>your business, not</>,
                <>just your <span className="text-white drop-shadow-[0_0_28px_rgba(255,255,255,0.65)] underline decoration-[#2E9BFF] decoration-4 underline-offset-8">slide deck.</span></>,
              ]}
            />
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
              className="mt-6 sm:mt-7 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              Cortenex AI designs, engineers, and deploys intelligent AI agents, custom bots, workflow automations, and modern web applications that save hours and scale your operations.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.65, ease: EASE }}
              className="mt-8 sm:mt-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4"
            >
              <Link
                to="/services"
                data-testid="hero-primary-cta"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#03060C] shadow-[0_0_30px_rgba(255,255,255,0.35)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_45px_rgba(255,255,255,0.65)] hover:scale-[1.02] active:scale-95"
              >
                See what we build
                <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </Link>
              <Link
                to="/work"
                data-testid="hero-secondary-cta"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:border-white/60 hover:bg-white/[0.12] active:scale-95"
              >
                Results with numbers
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="mt-10 sm:mt-12 grid grid-cols-2 sm:flex sm:flex-wrap gap-x-8 sm:gap-x-10 gap-y-5"
              data-testid="hero-stats"
            >
              {[
                ["20+", "custom AI agents & bots deployed"],
                ["90%+", "routine workflow tasks automated"],
                ["100%", "bespoke code & full client IP ownership"]
              ].map(([v, l]) => (
                <div key={l} className="group">
                  <div className="font-display text-3xl font-bold text-white transition-colors duration-300 group-hover:text-[#00F2FE]">{v}</div>
                  <div className="mt-1 max-w-[180px] text-xs leading-snug text-slate-400">{l}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right Column: Dedicated Interactive Particle Terminal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.35, ease: EASE }}
            className="hidden sm:flex lg:col-span-5 xl:col-span-5 justify-center w-full"
          >
            <div className="relative w-full max-w-lg rounded-2xl sm:rounded-3xl border border-[#2E9BFF]/30 bg-gradient-to-b from-[#0B1528]/85 via-[#080E1A]/90 to-[#03060C]/95 p-3.5 sm:p-4 backdrop-blur-2xl shadow-[0_0_60px_rgba(46,155,255,0.18)]">
              {/* Corner HUD accents */}
              <div className="absolute top-2 left-2 h-2.5 w-2.5 border-t-2 border-l-2 border-[#00F2FE]/80 rounded-tl-sm pointer-events-none" />
              <div className="absolute top-2 right-2 h-2.5 w-2.5 border-t-2 border-r-2 border-[#00F2FE]/80 rounded-tr-sm pointer-events-none" />
              <div className="absolute bottom-2 left-2 h-2.5 w-2.5 border-b-2 border-l-2 border-[#00F2FE]/80 rounded-bl-sm pointer-events-none" />
              <div className="absolute bottom-2 right-2 h-2.5 w-2.5 border-b-2 border-r-2 border-[#00F2FE]/80 rounded-br-sm pointer-events-none" />

              {/* Terminal Header */}
              <div className="flex items-center justify-between border-b border-[#2E9BFF]/20 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="pulse-dot h-2 w-2 rounded-full bg-[#00F2FE]" />
                  <span className="font-mono2 text-[10px] tracking-widest text-[#00F2FE] uppercase">3D NEURAL REACTOR</span>
                </div>
                <span className="font-mono2 text-[10px] text-slate-400">LATENCY 12ms · 512 NODES</span>
              </div>

              {/* 3D Neural Reactor Canvas Container */}
              <div className="relative h-[340px] sm:h-[400px] w-full overflow-hidden rounded-xl bg-[#03060C]/90 shadow-inner">
                <NeuralCore />
              </div>

              {/* Terminal Footer */}
              <div className="flex items-center justify-between border-t border-[#2E9BFF]/20 px-3 py-2 text-[10px] text-slate-400 font-mono2">
                <span>STATUS: OPTIMAL · LIVE</span>
                <span className="text-[#00F2FE] uppercase tracking-wider">TILT & EXPLORE IN 3D</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.9 }}
        className="hidden sm:flex absolute bottom-6 left-1/2 z-10 -translate-x-1/2 pointer-events-none"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono2 text-[11px] uppercase tracking-[0.3em] text-slate-500">scroll</span>
          <span className="block h-8 w-px bg-gradient-to-b from-[#2E9BFF]/70 to-transparent animate-pulse" />
        </div>
      </motion.div>
    </section>
  );
}

function ServicesBento() {
  return (
    <section className="relative py-24 sm:py-32" data-testid="services-bento">
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Everything between a rough idea and a model that earns its keep
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <Link to="/services" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E9BFF]" data-testid="bento-all-services-link">
              All services
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => {
            const Icon = SVC_ICONS[i];
            return (
              <Reveal key={s.id} delay={i * 0.07}>
                <Link
                  to={`/services#${s.id}`}
                  data-testid={`bento-card-${s.id}`}
                  className="bento-card group flex h-full min-h-[240px] flex-col justify-between rounded-2xl p-7"
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/10 text-[#2E9BFF] transition-colors duration-300 group-hover:text-[#00F2FE]">
                        <Icon size={20} strokeWidth={1.8} />
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-semibold tracking-tight sm:text-2xl">{s.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{s.desc.split("—")[0]}</p>
                  </div>
                  <div className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-[#2E9BFF] opacity-100 sm:opacity-0 transition-all duration-300 group-hover:opacity-100">
                    Explore <ArrowUpRight size={14} />
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WorkSpotlight() {
  const [cases, setCases] = useState(CASES);

  useEffect(() => {
    let isMounted = true;
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";
    fetch(`${BACKEND_URL}/api/public/projects`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data && Array.isArray(data.projects) && data.projects.length > 0) {
          setCases(data.projects);
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="relative border-y border-[#2E9BFF]/10 bg-[#050A14] py-24 sm:py-32" data-testid="work-spotlight">
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Results we can put a number on
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <Link to="/work" data-testid="spotlight-all-work-link" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E9BFF]">
              All case studies
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cases.slice(0, 3).map((c, i) => {
            const projectSlug = c.slug || slugify(c.title);
            const m = (c.metrics && c.metrics[0]) || ["10x", "improvement"];
            const mVal = Array.isArray(m) ? m[0] : (m.value ?? m.v ?? "");
            const mLbl = Array.isArray(m) ? m[1] : (m.label ?? m.l ?? "");
            return (
              <Reveal key={c.id || projectSlug || c.title} delay={i * 0.1}>
                <Link to={`/work/${projectSlug}`} className="bento-card group flex h-full flex-col rounded-2xl" data-testid={`spotlight-case-${i}`}>
                  <div className="clipped-frame relative overflow-hidden bg-[#060C18]">
                    {(() => {
                      const mk = SPOTLIGHT_MOTION[projectSlug] ?? VIDEO_TO_MOTION[c.video];
                      const Motion = mk ? (MOTION_VARIANTS[mk] || MOTION_BLOCKS[mk]) : null;
                      if (Motion) {
                        return (
                          <div className="h-[250px] sm:h-[260px] w-full transition-transform duration-700 group-hover:scale-[1.02]">
                            <Motion />
                          </div>
                        );
                      }
                      if (c.cover_image_url || c.thumbnail_url) {
                        return (
                          <div className="relative h-[250px] sm:h-[260px] w-full">
                            <img
                              src={c.cover_image_url || c.thumbnail_url}
                              alt={c.title}
                              className="h-full w-full object-cover opacity-70 transition-all duration-700 group-hover:scale-105 group-hover:opacity-95"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-transparent to-transparent" />
                          </div>
                        );
                      }
                      return (
                        <div className="relative h-[250px] sm:h-[260px] w-full">
                          <video
                            src={VIDEOS[c.video] || VIDEOS["database"]}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="h-full w-full object-cover opacity-70 transition-all duration-700 group-hover:scale-105 group-hover:opacity-95"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-transparent to-transparent" />
                        </div>
                      );
                    })()}
                  </div>
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="mb-3">
                      <span className="inline-block rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3 py-1 font-mono2 text-[10.5px] uppercase tracking-[0.16em] text-[#00F2FE]">
                        {c.label || `${c.category || "AI Engineering"} · ${c.industry || "General"}`}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-white">{c.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{c.built}</p>
                    <div className="mt-auto pt-6 flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-white">
                        {mVal}
                      </span>
                      <span className="text-xs text-slate-500">{mLbl}</span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ProcessStrip() {
  return (
    <section
      className="relative border-t border-[#2E9BFF]/10 bg-[#040914] py-20 sm:py-28"
      data-testid="process-strip"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-10">
        <Reveal>
          <div className="mb-3 font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
            Delivery cadence
          </div>
          <h2 className="max-w-2xl font-display text-2xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            A short path from question to production
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            From initial metric alignment to a monitored production system, every stage has a clear milestone.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:gap-px sm:overflow-hidden sm:rounded-2xl sm:border sm:border-[#2E9BFF]/15 sm:bg-[#2E9BFF]/15 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((p, i) => (
            <Reveal
              key={p.step}
              delay={i * 0.08}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#2E9BFF]/15 bg-[#060C18] p-6 sm:rounded-none sm:border-0 sm:p-7"
            >
              <div>
                <div className="font-mono2 text-xs font-semibold text-[#2E9BFF]">{p.step}</div>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  {p.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
              </div>
              <div className="mt-6">
                <span className="inline-block rounded-full border border-[#2E9BFF]/25 bg-[#2E9BFF]/5 px-3 py-1 font-mono2 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                  {p.time}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonial() {
  return (
    <section className="relative overflow-hidden border-y border-white/10 bg-[#050A14] py-24 sm:py-32" data-testid="testimonial">
      {/* Subtle cyan ambient glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[450px] w-[650px] rounded-full bg-[radial-gradient(circle,rgba(0,242,254,0.08),transparent_70%)] blur-3xl" />

      <div className="relative mx-auto max-w-4xl px-6 sm:px-10">
        <Reveal>
          <div className="rounded-3xl border border-white/20 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-5 sm:p-12 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00F2FE]/30 bg-[#00F2FE]/10 px-3.5 py-1 text-[11px] font-mono2 uppercase tracking-[0.18em] text-[#00F2FE]">
                <Zap size={12} /> AI Automation in Production
              </span>
              <span className="font-mono2 text-xs text-slate-400">94% manual hours saved · 10x catalog speed</span>
            </div>
            <svg viewBox="0 0 48 48" className="h-10 w-10 text-white/80" fill="currentColor" aria-hidden="true">
              <path d="M10 34c-3 0-6-3-6-8 0-8 6-14 13-16l1 3c-4 2-7 5-7 9h3c3 0 5 2 5 6s-3 6-6 6zm22 0c-3 0-6-3-6-8 0-8 6-14 13-16l1 3c-4 2-7 5-7 9h3c3 0 5 2 5 6s-3 6-6 6z" />
            </svg>
            <blockquote className="mt-6 font-display text-xl font-medium leading-snug tracking-tight text-white sm:text-3xl">
              "Cortenex turned our biggest operational bottleneck into our greatest competitive advantage. We automated our entire product listing and catalog pipeline end-to-end saving 94% of manual effort and publishing collections 10x faster with zero errors."
            </blockquote>
            <cite className="mt-6 block text-sm not-italic text-slate-300">
              <span className="font-semibold text-white">Tariq Mansoor</span> — Head of Operations & Ecommerce Growth
            </cite>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function LaunchOffer() {
  return (
    <section
      className="relative overflow-hidden border-t border-[#2E9BFF]/15 bg-[#040914] py-20 sm:py-28"
      data-testid="launch-offer"
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] max-w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(0,242,254,0.09),transparent)] blur-3xl" />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-10">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#00F2FE]/30 bg-[#00F2FE]/10 px-3.5 py-1 backdrop-blur-md">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
              <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                CORTENEX AI LAUNCH OFFER
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Experience It Before You Invest.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
              See what AI can do for your business before making a commitment. We help you understand the solution, experience its value and move forward with confidence.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <Reveal delay={0.08} className="h-full">
            <div
              className="bento-card flex h-full flex-col justify-between rounded-2xl p-6 sm:p-8"
              data-testid="launch-offer-demo"
            >
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#00F2FE]/30 bg-[#00F2FE]/10 text-[#00F2FE]">
                  <PlayCircle size={22} />
                </div>
                <div className="font-mono2 text-xs font-semibold uppercase tracking-[0.18em] text-[#00F2FE]">
                  FREE PRODUCT DEMO
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  We demonstrate a working version of your proposed solution so you can experience its capabilities and understand how it can help your business.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.16} className="h-full">
            <div
              className="bento-card flex h-full flex-col justify-between rounded-2xl p-6 sm:p-8"
              data-testid="launch-offer-maintenance"
            >
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 text-[#2E9BFF]">
                  <ShieldCheck size={22} />
                </div>
                <div className="font-mono2 text-xs font-semibold uppercase tracking-[0.18em] text-[#2E9BFF]">
                  1 MONTH FREE MAINTENANCE
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Get one month of post-launch maintenance and support after your product goes live, helping ensure a smooth start.
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.22}>
          <div className="mt-10 flex justify-center">
            <Link
              to="/contact"
              data-testid="launch-offer-cta"
              onClick={() => trackCroEvent("discovery_call_click", "launch-offer-cta")}
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-semibold text-[#03060C] shadow-[0_0_30px_rgba(255,255,255,0.35)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_45px_rgba(255,255,255,0.65)] hover:scale-[1.02] active:scale-95"
            >
              Book Your Free Demo
              <ArrowUpRight size={17} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  const [seoConfig, setSeoConfig] = useState(null);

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

  const homePageSeo = seoConfig?.pages?.home || {};
  const globalSeo = seoConfig?.global || {};

  const title = homePageSeo.title || globalSeo.default_title || "Cortenex AI — AI Automation, Agents & Custom Software | Karachi, Pakistan";
  const description = homePageSeo.description || globalSeo.default_description || "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide. Based in Karachi, Pakistan. Serving clients globally.";
  const canonical = homePageSeo.canonical || homePageSeo.canonical_url || "/";
  const ogTitle = homePageSeo.og_title || title;
  const ogDescription = homePageSeo.og_description || description;
  const ogImage = homePageSeo.og_image || globalSeo.default_og_image || null;
  const robots = homePageSeo.robots || "index, follow";

  const schema = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": globalSeo.org_name || globalSeo.organization_name || "Cortenex AI",
    "url": globalSeo.canonical_domain || "https://cortenexai.com",
    "logo": globalSeo.org_logo_url || globalSeo.organization_logo || "https://cortenexai.com/android-chrome-512x512.png",
    "image": ogImage || "https://cortenexai.com/android-chrome-512x512.png",
    "description": globalSeo.org_description || globalSeo.organization_description || description,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Karachi",
      "addressCountry": "PK"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 24.8607,
      "longitude": 67.0011
    },
    "telephone": "+923292275685",
    "priceRange": "$$$$",
    "sameAs": globalSeo.social_links
      ? Object.values(globalSeo.social_links).filter(Boolean)
      : [
        "https://www.linkedin.com/company/cortenex-ai/",
        "https://github.com/aicortenex-cell",
        "https://twitter.com/cortenexai"
      ]
  };

  return (
    <main id="main" data-testid="home-page">
      <SEO
        title={title}
        description={description}
        canonical={canonical}
        ogTitle={ogTitle}
        ogDescription={ogDescription}
        ogUrl="https://cortenexai.com/"
        ogImage={ogImage}
        robots={robots}
        schema={schema}
        keywords={homePageSeo.focus_keyword}
      />
      <Hero />
      <Marquee />
      <ServicesBento />
      <WorkSpotlight />
      <StoryChapter />
      <ProcessStrip />
      <ScrollSequence />
      <Testimonial />
      <LaunchOffer />
      <CtaBanner />
    </main>
  );
}
