import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Reveal } from "../components/Reveal";
import CtaBanner from "../components/CtaBanner";
import { TEAM, PROCESS, INDUSTRIES, VIDEOS } from "../data/content";
import SEO from "../components/SEO";

const VALUES = [
  ["Outcomes over output", "We agree on one business metric before writing code, and we report against it every fortnight."],
  ["Small, senior teams", "Every squad is led by engineers who have shipped AI to production before. No bait-and-switch staffing."],
  ["Plain-language honesty", "If AI is the wrong tool, we say so. Sometimes the best answer is a better spreadsheet."],
  ["Responsible by design", "Fairness checks, privacy reviews and human oversight are part of the build, not an afterthought."],
  ["Built to hand over", "Clean code, real documentation and pairing mean your team can run it without us."],
  ["Always learning", "One day each fortnight is reserved for research, open source and teaching each other."],
];

export default function About() {
  const { hash } = useLocation();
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
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }
  }, [hash]);

  const aboutPageSeo = seoConfig?.pages?.about || {};
  const globalSeo = seoConfig?.global || {};

  const title = aboutPageSeo.title || "About Cortenex AI — AI Engineering Team | Karachi, Pakistan";
  const description = aboutPageSeo.description || "Meet the Cortenex AI engineering team. We are senior practitioners building custom AI agents, automated workflows, and enterprise web applications with full client code and IP ownership.";
  const canonical = aboutPageSeo.canonical_url || "/about";
  const ogTitle = aboutPageSeo.og_title || title;
  const ogDescription = aboutPageSeo.og_description || description;
  const ogImage = aboutPageSeo.og_image || globalSeo.default_og_image || null;
  const robots = aboutPageSeo.robots || "index, follow";

  const schema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "name": title,
    "description": description,
    "url": "https://cortenexai.com/about",
    "mainEntity": {
      "@type": "Organization",
      "name": "Cortenex AI",
      "url": "https://cortenexai.com",
      "description": "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide."
    }
  };

  return (
    <main id="main" data-testid="about-page">
      <SEO
        title={title}
        description={description}
        canonical={canonical}
        ogTitle={ogTitle}
        ogDescription={ogDescription}
        ogUrl="https://cortenexai.com/about"
        ogImage={ogImage}
        robots={robots}
        schema={schema}
        keywords={aboutPageSeo.focus_keyword}
      />
      <section className="relative overflow-hidden pt-28 pb-12 sm:pt-36 sm:pb-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_circle_at_20%_10%,rgba(46,155,255,0.1),transparent_55%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:gap-12 px-5 sm:px-10 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/25 bg-[#2E9BFF]/10 px-3.5 py-1">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
              <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                AUTOMATION · INNOVATION · GROWTH
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
              Engineers first, because AI only matters once it ships
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              We started Cortenex AI to help businesses move from manual bottlenecks to autonomous workflows.
              Today, our squad builds custom AI agents, automated bots, and full-stack web applications that deliver measurable time and cost savings.
            </p>
            <div className="mt-10 grid grid-cols-2 sm:flex sm:flex-wrap gap-x-10 gap-y-5" data-testid="about-stats">
              {[
                ["20+", "custom AI agents, bots & apps deployed"],
                ["90%+", "reduction in manual operational tasks"],
                ["100%", "source code & IP owned by the client"]
              ].map(([v, l]) => (
                <div key={l}>
                  <div className="font-display text-3xl font-bold text-white">{v}</div>
                  <div className="mt-1 max-w-[170px] text-xs leading-snug text-slate-500">{l}</div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="clipped-frame relative overflow-hidden border border-[#2E9BFF]/20" data-testid="about-hero-video">
              <video src={VIDEOS.wrap} autoPlay muted loop playsInline className="aspect-[4/3] w-full object-cover opacity-85" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#03060C]/75 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">The studio, at work</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-24 sm:py-32" data-testid="values-section">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Six rules we don't bend</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06}>
                <div className="bento-card h-full rounded-2xl p-5 sm:p-7" data-testid={`value-${i}`}>
                  <h3 className="font-display text-xl font-semibold tracking-tight">{t}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="process" className="scroll-mt-20 border-y border-[#2E9BFF]/10 bg-[#050A14] py-24 sm:py-32" data-testid="process-section">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">A short path from question to production</h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              The same four stages run through every engagement, whether it lasts three weeks or three years.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((p, i) => (
              <Reveal key={p.step} delay={i * 0.08}>
                <div className="bento-card flex h-full flex-col rounded-2xl p-5 sm:p-7" data-testid={`process-step-${i}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono2 text-xs text-[#2E9BFF]">{p.step}</span>
                    <span className="rounded-full border border-[#2E9BFF]/25 px-3 py-1 font-mono2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{p.time}</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight">{p.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
                  <ul className="mt-5 space-y-2 border-t border-[#2E9BFF]/10 pt-4 text-xs text-slate-500">
                    {p.detail.map((d) => <li key={d} className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-[#00F2FE]" />{d}</li>)}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-32" data-testid="leadership-section">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Practitioners who still review code and sit in client demos</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.07} className={i === 0 ? "sm:col-span-2 lg:col-span-1" : ""}>
                <div className="bento-card group h-full rounded-2xl p-8" data-testid={`team-${m.name.toLowerCase().replace(/\s+/g, "-")}`}>
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2E9BFF]/30 bg-gradient-to-br from-[#2E9BFF]/25 to-[#00F2FE]/10 font-display text-xl font-bold text-white transition-transform duration-500 group-hover:scale-105">
                    {m.initials}
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">{m.name}</h3>
                  <div className="mt-1 font-mono2 text-[12px] uppercase tracking-[0.16em] text-[#00F2FE]">{m.role}</div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{m.bio}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#2E9BFF]/10 bg-[#050A14] py-24 sm:py-32" data-testid="industries-section">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Domain knowledge where the data is messy</h2>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[#2E9BFF]/10 bg-[#2E9BFF]/10 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.05} className="bg-[#060C18] p-6">
                <h3 className="font-display text-lg font-semibold tracking-tight">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner title="Let's see if we're a good fit" text="A technical consultation with one of our engineers. No slides, no sales pressure, no obligation." cta="Start a conversation" />
    </main>
  );
}
