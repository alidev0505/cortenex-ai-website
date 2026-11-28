import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, ChevronDown, Zap, Bot, Sparkles, TrendingUp, Eye, Code2 } from "lucide-react";
import { Reveal } from "../components/Reveal";
import CtaBanner from "../components/CtaBanner";
import { MOTION_BLOCKS } from "../components/motion";
import { SERVICES, VIDEOS } from "../data/content";
import SEO from "../components/SEO";

const SVC_ICONS = { "ai-automation": Zap, "ai-agents": Bot, "generative-ai": Sparkles, "machine-learning": TrendingUp, "computer-vision": Eye, software: Code2 };
const SVC_VIDEOS = { "ai-automation": "aiAutomation", "ai-agents": "database", "generative-ai": "sphere", "machine-learning": "chip", "computer-vision": "fingerprint", software: "focused" };

const PLANS = [
  {
    name: "Proof of concept sprint",
    desc: "Rapid prototype on your actual data to validate technical feasibility, accuracy, and business ROI before full capital commitment.",
    price: "2–3 weeks",
    unit: "time-boxed sprint",
    features: [
      "Data audit & security assessment",
      "Working prototype & benchmark metrics",
      "Live stakeholder demonstration",
      "Production roadmap & fixed estimate",
      "Clear go / no-go decision gate"
    ],
    featured: false,
    cta: "Scope a sprint",
    testid: "plan-sprint-btn"
  },
  {
    name: "Turnkey product build",
    desc: "A dedicated cross-functional engineering squad takes your website, software application, or AI automation from architecture to production.",
    price: "8–16 weeks",
    unit: "milestone delivery",
    features: [
      "Dedicated senior squad (AI, Full-Stack, UX)",
      "Fortnightly demos & continuous shipping",
      "Enterprise security, CI/CD & monitoring",
      "Full documentation & team onboarding",
      "100% IP & code handover with zero lock-in"
    ],
    featured: true,
    cta: "Start a project",
    testid: "plan-build-btn"
  },
  {
    name: "Embedded engineering squad",
    desc: "Senior AI researchers, frontend developers, and cloud platform engineers who integrate directly into your internal engineering workflows.",
    price: "Ongoing",
    unit: "monthly retainer",
    features: [
      "Senior specialized ML & full-stack engineers",
      "Works within your GitHub, Jira & rituals",
      "Architecture reviews & team mentoring",
      "Flexible capacity scaling month-to-month",
      "Dedicated senior technical lead"
    ],
    featured: false,
    cta: "Discuss staffing",
    testid: "plan-embedded-btn"
  },
];

const FAQS = [
  [
    "What kind of business processes can Cortenex AI automate?",
    "We automate repetitive, high-friction operational workflows—such as invoice and document processing, customer triage, WhatsApp & CRM lead management, multi-platform catalog listings, and data reconciliation. We design human-in-the-loop controls so your team steps in only where human judgment is needed."
  ],
  [
    "Can your automations integrate with our existing CRM, ERP, and internal tools?",
    "Yes. We build custom, secure API bridges that plug straight into your existing software—including Salesforce, HubSpot, SAP, NetSuite, WhatsApp Cloud, Slack, and internal legacy databases—meaning you don't need to rebuild your workflow from scratch."
  ],
  [
    "Do you build complete software products or just the AI layer?",
    "We engineer complete, production-grade software applications from end to end. Our squads handle product architecture, modern UI/UX design, resilient backend services, scalable databases, and cloud infrastructure, delivering a ready-to-use product rather than an isolated model."
  ],
  [
    "Can you design and develop high-performance, responsive websites and web apps?",
    "Yes. We build custom, responsive web platforms and client portals tailored for speed, SEO, and seamless usability across mobile, tablet, and desktop. We use modern stacks like React, Next.js, and Tailwind CSS with enterprise-grade security and analytics built in."
  ],
  [
    "Who owns the custom code, designs, and intellectual property?",
    "You do. 100% of all custom source code, design files, trained pipelines, database schemas, and documentation are transferred to your company repository and cloud accounts. There is zero vendor lock-in."
  ],
  [
    "What support and maintenance do you provide after launch?",
    "We offer ongoing support packages covering uptime monitoring, cloud cost optimization, feature iterations, and bug fixes—or conduct a structured handover with documentation if your internal engineers prefer to maintain the system."
  ],
];

export default function Services() {
  const { hash } = useLocation();
  const [seoConfig, setSeoConfig] = useState(null);
  const [dynamicFaqs, setDynamicFaqs] = useState(null);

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
    fetch(`${BACKEND_URL}/api/public/faqs?page_slug=services`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && Array.isArray(data?.faqs) && data.faqs.length > 0) {
          setDynamicFaqs(data.faqs.map((f) => [f.question, f.direct_answer]));
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const activeFaqs = dynamicFaqs || FAQS;

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }
  }, [hash]);

  const servicesPageSeo = seoConfig?.pages?.services || {};
  const globalSeo = seoConfig?.global || {};

  const title = servicesPageSeo.title || "AI Automation, Agents, Custom Software & Websites — Cortenex AI";
  const description = servicesPageSeo.description || "Explore Cortenex AI services: AI workflow automation, autonomous task agents, generative AI & RAG, custom software, and responsive web platforms. Fixed sprints and dedicated engineering squads.";
  const canonical = servicesPageSeo.canonical || servicesPageSeo.canonical_url || "/services";
  const ogTitle = servicesPageSeo.og_title || title;
  const ogDescription = servicesPageSeo.og_description || description;
  const ogImage = servicesPageSeo.og_image || globalSeo.default_og_image || null;
  const robots = servicesPageSeo.robots || "index, follow";

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "serviceType": "AI & Software Engineering Services",
      "provider": {
        "@type": "Organization",
        "name": globalSeo.org_name || globalSeo.organization_name || "Cortenex AI",
        "url": globalSeo.canonical_domain || "https://cortenexai.com"
      },
      "areaServed": "Global",
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Cortenex AI Services",
        "itemListElement": SERVICES.map((s) => ({
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": s.title,
            "description": s.desc
          }
        }))
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": activeFaqs.map(([q, a]) => ({
        "@type": "Question",
        "name": q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": a
        }
      }))
    }
  ];

  return (
    <main id="main" data-testid="services-page">
      <SEO
        title={title}
        description={description}
        canonical={canonical}
        ogTitle={ogTitle}
        ogDescription={ogDescription}
        ogUrl="https://cortenexai.com/services"
        ogImage={ogImage}
        robots={robots}
        schema={schema}
        keywords={servicesPageSeo.focus_keyword}
      />
      <section className="relative overflow-hidden pt-28 pb-12 sm:pt-36 sm:pb-16 lg:pt-40 lg:pb-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_circle_at_30%_10%,rgba(46,155,255,0.1),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
          <Reveal>
            <h1 className="max-w-3xl font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
              Automation and agents first, the full AI toolkit behind them
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Bring us a business problem, not a technology. We combine the right mix of
              modelling, data and product engineering — then stay until it performs in production.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-7xl space-y-14 sm:space-y-20 px-6 sm:px-10">
          {SERVICES.map((s, i) => {
            const Icon = SVC_ICONS[s.id];
            const Motion = MOTION_BLOCKS[s.id];
            const flip = i % 2 === 1;
            return (
              <article key={s.id} id={s.id} className="scroll-mt-28" data-testid={`svc-section-${s.id}`}>
                <Reveal>
                  <div className={`grid items-center gap-10 lg:grid-cols-2 ${flip ? "lg:[&>*:first-child]:order-2" : ""}`}>
                    <div>
                      <div className="flex items-center gap-4">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2E9BFF]/25 bg-[#2E9BFF]/10 text-[#2E9BFF]">
                          <Icon size={22} strokeWidth={1.8} />
                        </span>
                        <div>
                          <div className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-slate-500">{s.tag}</div>
                          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{s.title}</h2>
                        </div>
                      </div>
                      <p className="mt-5 text-sm leading-relaxed text-slate-400 sm:text-base">{s.desc}</p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        {s.tags.map((t) => (
                          <span key={t} className="rounded-full border border-[#2E9BFF]/20 bg-[#2E9BFF]/5 px-3 py-1 font-mono2 text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            {t}
                          </span>
                        ))}
                      </div>
                      <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                        {s.points.map(([b, d]) => (
                          <li key={b} className="flex gap-2.5 text-sm">
                            <Check size={16} className="mt-0.5 shrink-0 text-[#00F2FE]" />
                            <span className="text-slate-400"><b className="block font-semibold text-slate-200">{b}</b>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="clipped-frame relative overflow-hidden border border-[#2E9BFF]/20">
                      {Motion ? (
                        <div className="aspect-[4/3] w-full pb-5" data-testid={`svc-motion-${s.id}`}>
                          <Motion />
                        </div>
                      ) : (
                        <>
                          <video src={VIDEOS[SVC_VIDEOS[s.id]]} autoPlay muted loop playsInline className="aspect-[4/3] w-full object-cover opacity-80" />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#03060C]/70 via-transparent to-transparent" />
                          <span className="absolute bottom-4 left-4 font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">{s.title} — in production</span>
                        </>
                      )}
                    </div>
                  </div>
                </Reveal>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-[#2E9BFF]/10 bg-[#050A14] py-24 sm:py-32" data-testid="engagement-models">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <div className="max-w-3xl">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3.5 py-1">
                <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                  ENGAGEMENT MODELS
                </span>
              </div>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl text-white">
                Flexible ways to partner with Cortenex AI
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-400 sm:text-lg">
                Whether you need to prove a concept rapidly, build a full-scale AI and software product, or embed senior engineers into your existing technical team.
              </p>
            </Reveal>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 0.08}>
                <div className={`bento-card flex h-full flex-col rounded-2xl p-6 sm:p-8 ${p.featured ? "border-white/30 bg-gradient-to-b from-white/[0.08] to-white/[0.02] shadow-[0_0_40px_rgba(255,255,255,0.06)]" : ""}`}>
                  {p.featured && (
                    <span className="mb-4 inline-block w-fit rounded-full bg-white px-3 py-1 font-mono2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#03060C] shadow-[0_0_15px_rgba(255,255,255,0.4)]">
                      Flagship
                    </span>
                  )}
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-white">{p.name}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{p.desc}</p>
                  <div className="mt-6 font-display text-3xl font-bold text-white">
                    {p.price} <span className="text-sm font-normal text-slate-500">· {p.unit}</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-400">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <Check size={16} className="mt-0.5 shrink-0 text-[#00F2FE]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/contact"
                    data-testid={p.testid}
                    className={`mt-8 inline-flex justify-center rounded-full px-6 py-3 text-sm font-semibold transition-all duration-300 active:scale-95 ${p.featured ? "bg-white text-[#03060C] shadow-[0_0_25px_rgba(255,255,255,0.35)] hover:bg-slate-100 hover:shadow-[0_0_35px_rgba(255,255,255,0.6)] hover:scale-[1.02]" : "border border-white/20 text-slate-200 hover:border-white/60 hover:bg-white/[0.08]"}`}
                  >
                    {p.cta || (p.featured ? "Start a build" : "Plan it together")}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-32" data-testid="services-faq">
        <div className="mx-auto max-w-3xl px-6 sm:px-10">
          <Reveal>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Questions we hear often</h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {activeFaqs.map(([q, a], i) => (
              <Reveal key={q} delay={i * 0.05}>
                <details className="group rounded-xl border border-[#2E9BFF]/10 bg-[#0B132B]/40 px-6 py-5 transition-colors open:border-[#2E9BFF]/35" data-testid={`faq-${i}`}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold tracking-tight text-slate-100 marker:hidden [&::-webkit-details-marker]:hidden">
                    {q}
                    <ChevronDown size={18} className="shrink-0 text-slate-400 transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner title="Not sure which service fits?" text="Tell us the outcome you want. We will suggest the shortest route there — even if that means a smaller project." cta="Book a discovery call" />
    </main>
  );
}
