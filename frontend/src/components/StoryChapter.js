import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

const PANELS = [
  { k: "Frame", t: "Every engagement starts with the metric that matters", d: "We agree on one business number before any code is written — then report against it every fortnight." },
  { k: "Build", t: "Senior engineers, shipping in production from week one", d: "Small squads, real releases, testing and monitoring built in — not bolted on after." },
  { k: "Run", t: "Systems that keep earning after launch day", d: "We stay on to retrain, tune and hand over — so your team owns the outcome, not just the model." },
];

export default function StoryChapter() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <section ref={ref} className="relative overflow-hidden" style={{ height: isMobile ? "220vh" : "280vh" }} data-testid="story-chapter">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        {/* ambient glow that drifts as you scroll */}
        <motion.div
          style={{ y: useSpring(useTransform(scrollYProgress, [0, 1], [40, -140]), { stiffness: 50, damping: 18 }) }}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[450px] sm:h-[580px] w-[500px] sm:w-[850px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(46,155,255,0.18),transparent)] blur-3xl"
        />

        {/* Stage progress pill */}
        <div className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-20 flex max-w-[92vw] items-center gap-3 sm:gap-6 rounded-full border border-[#2E9BFF]/20 bg-[#080E1A]/85 px-4 sm:px-6 py-2 backdrop-blur-md">
          {PANELS.map((p, i) => (
            <div key={p.k} className="flex items-center gap-2 shrink-0">
              <span className="font-mono2 text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-300">
                0{i + 1} {p.k}
              </span>
              {i < PANELS.length - 1 && <span className="h-1 w-1 rounded-full bg-slate-600" />}
            </div>
          ))}
        </div>

        <div className="relative z-10 mx-auto w-full max-w-4xl px-6 sm:px-10">
          {PANELS.map((p, i) => {
            const start = i / PANELS.length;
            const end = (i + 1) / PANELS.length;
            return (
              <ChapterPanel key={p.k} panel={p} index={i} progress={scrollYProgress} range={[start, end]} />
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

  // Crossfade cleanly
  const fadeInEnd = index === 0 ? mid - 0.08 : start + 0.08;
  const fadeOutStart = index === 2 ? mid + 0.08 : end - 0.08;
  const opacity = useTransform(
    progress,
    [start, fadeInEnd, fadeOutStart, end],
    [index === 0 ? 1 : 0, 1, 1, index === 2 ? 1 : 0]
  );
  const y = useTransform(progress, [start, mid, end], [50, 0, -50]);
  const scale = useTransform(progress, [start, mid, end], [0.95, 1, 0.97]);

  return (
    <motion.div
      style={{ opacity, y, scale }}
      className="absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto max-w-3xl px-6 text-center sm:px-10"
      data-testid={`chapter-${index}`}
    >
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-4 py-1.5 backdrop-blur-md">
        <span className="font-mono2 text-xs font-bold text-[#00F2FE]">STAGE 0{index + 1}</span>
        <span className="h-1 w-1 rounded-full bg-slate-400" />
        <span className="font-mono2 text-xs uppercase tracking-[0.2em] text-slate-300">{panel.k}</span>
      </div>

      <h3 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl text-white">
        {panel.t}
      </h3>
      <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
        {panel.d}
      </p>
    </motion.div>
  );
}
