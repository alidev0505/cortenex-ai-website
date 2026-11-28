import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

const PANELS = [
  {
    k: "Frame",
    t: "Every engagement starts with the metric that matters",
    d: "We agree on one business number before any code is written — then report against it every fortnight.",
  },
  {
    k: "Build",
    t: "Senior engineers, shipping in production from week one",
    d: "Small squads, real releases, testing and monitoring built in — not bolted on after.",
  },
  {
    k: "Run",
    t: "Systems that keep earning after launch day",
    d: "We stay on to retrain, tune and hand over — so your team owns the outcome, not just the model.",
  },
];

export default function StoryChapter() {
  const ref = useRef(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (e) => setReduced(e.matches);
    mq.addEventListener?.("change", onMotionChange);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      mq.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      const idx = Math.min(
        PANELS.length - 1,
        Math.max(0, Math.floor(v * PANELS.length))
      );
      setActiveStage(idx);
    });
  }, [scrollYProgress]);

  const glowY = useSpring(useTransform(scrollYProgress, [0, 1], [30, -110]), {
    stiffness: 50,
    damping: 18,
  });

  if (reduced) {
    return (
      <section
        ref={ref}
        className="relative overflow-x-clip py-20 sm:py-28"
        data-testid="story-chapter"
      >
        <div className="mx-auto max-w-4xl space-y-12 px-5 sm:px-10">
          {PANELS.map((p, index) => (
            <div
              key={p.k}
              className="rounded-3xl border border-[#2E9BFF]/15 bg-[#080E1A]/80 p-6 sm:p-10 text-center"
              data-testid={`chapter-${index}`}
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-1.5">
                <span className="font-mono2 text-xs font-bold text-[#00F2FE]">
                  STAGE 0{index + 1}
                </span>
                <span className="h-1 w-1 rounded-full bg-slate-400" />
                <span className="font-mono2 text-xs uppercase tracking-[0.2em] text-slate-300">
                  {p.k}
                </span>
              </div>
              <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                {p.t}
              </h3>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-lg">
                {p.d}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={ref}
      className="relative overflow-x-clip"
      style={{ height: isMobile ? "220vh" : "260vh" }}
      data-testid="story-chapter"
    >
      <div className="sticky top-0 flex h-[100dvh] min-h-[540px] flex-col items-center justify-center overflow-hidden px-4 pt-20 pb-8 sm:px-10 sm:pt-24 sm:pb-12">
        {/* Ambient glow that drifts as you scroll */}
        <motion.div
          style={{ y: glowY }}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] sm:h-[580px] w-[360px] sm:w-[850px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(46,155,255,0.18),transparent)] blur-3xl"
        />

        {/* Stage progress pill in normal flex flow so it never collides with content */}
        <div className="relative z-20 mb-8 sm:mb-12 flex max-w-full flex-wrap items-center justify-center gap-2.5 sm:gap-5 rounded-full border border-[#2E9BFF]/20 bg-[#080E1A]/85 px-4 sm:px-6 py-2 backdrop-blur-md">
          {PANELS.map((p, i) => {
            const isActive = activeStage === i;
            return (
              <div key={p.k} className="flex items-center gap-2.5 sm:gap-5 shrink-0">
                <span
                  className={`font-mono2 text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors duration-300 ${
                    isActive ? "text-[#00F2FE] font-bold" : "text-slate-400"
                  }`}
                >
                  0{i + 1} {p.k}
                </span>
                {i < PANELS.length - 1 && (
                  <span className="h-1 w-1 rounded-full bg-slate-600" />
                )}
              </div>
            );
          })}
        </div>

        {/* Centered stage panel container with explicit min-height so panels never collapse or touch the pill */}
        <div className="relative z-10 flex w-full max-w-3xl min-h-[340px] sm:min-h-[380px] items-center justify-center">
          {PANELS.map((p, i) => {
            const start = i / PANELS.length;
            const end = (i + 1) / PANELS.length;
            return (
              <ChapterPanel
                key={p.k}
                panel={p}
                index={i}
                progress={scrollYProgress}
                range={[start, end]}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ChapterPanel({ panel, index, progress, range }) {
  const [start, end] = range;
  const mid = (start + end) / 2;

  const fadeInEnd = index === 0 ? mid - 0.08 : start + 0.08;
  const fadeOutStart = index === 2 ? mid + 0.08 : end - 0.08;
  const opacity = useTransform(
    progress,
    [start, fadeInEnd, fadeOutStart, end],
    [index === 0 ? 1 : 0, 1, 1, index === 2 ? 1 : 0]
  );
  const y = useTransform(progress, [start, mid, end], [32, 0, -32]);
  const scale = useTransform(progress, [start, mid, end], [0.96, 1, 0.98]);

  return (
    <motion.div
      style={{ opacity, y, scale }}
      className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center sm:px-6"
      data-testid={`chapter-${index}`}
    >
      <div className="mb-4 sm:mb-6 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-1.5 backdrop-blur-md">
        <span className="font-mono2 text-[11px] sm:text-xs font-bold text-[#00F2FE]">
          STAGE 0{index + 1}
        </span>
        <span className="h-1 w-1 rounded-full bg-slate-400" />
        <span className="font-mono2 text-[11px] sm:text-xs uppercase tracking-[0.2em] text-slate-300">
          {panel.k}
        </span>
      </div>

      <h3 className="font-display text-2xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-5xl">
        {panel.t}
      </h3>
      <p className="mx-auto mt-4 sm:mt-6 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-lg">
        {panel.d}
      </p>
    </motion.div>
  );
}
