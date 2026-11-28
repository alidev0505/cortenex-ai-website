import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from "framer-motion";

const FRAME_COUNT = 238;
const frameUrl = (i) => `/sequence/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

const CAPTIONS = [
  {
    at: 0.0,
    kicker: "The Problem",
    title: "Every business runs on signals it can't see",
    body: "Data pours in from every system, but most of it never becomes a decision.",
  },
  {
    at: 0.38,
    kicker: "The Method",
    title: "We turn raw signal into working intelligence",
    body: "Models trained on your data, engineered for production, measured on outcomes.",
  },
  {
    at: 0.74,
    kicker: "The Result",
    title: "AI that earns its keep",
    body: "Systems your teams actually use, with numbers you can point to.",
  },
];

export default function ScrollSequence({
  scrollLength = 320,
  maxDpr = 2,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const framesRef = useRef([]);
  const stepRef = useRef(1);
  const currentRef = useRef(-1);
  const rafRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(1);
  const [activeCaption, setActiveCaption] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const onViewportChange = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("orientationchange", onViewportChange, { passive: true });

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (e) => setReduced(e.matches);
    mq.addEventListener?.("change", onMotionChange);

    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
      mq.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  const effectiveLength = isMobile ? 210 : scrollLength;

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });
  const parallaxY = useSpring(useTransform(scrollYProgress, [0, 1], [24, -24]), {
    stiffness: 60,
    damping: 20,
  });

  useEffect(() => {
    const mobileAtMount = typeof window !== "undefined" && window.innerWidth < 768;
    const step = reduced ? FRAME_COUNT : mobileAtMount ? 3 : 1;
    stepRef.current = step;

    const idxs = [];
    for (let i = 0; i < FRAME_COUNT; i += step) idxs.push(i);
    if (!reduced && idxs[idxs.length - 1] !== FRAME_COUNT - 1) {
      idxs.push(FRAME_COUNT - 1);
    }

    let alive = true;
    let initialLoaded = false;
    let observer = null;

    const startLoading = () => {
      if (!alive || framesRef.current.length > 0) return;
      const imgs = idxs.map((i, arrIdx) => {
        const img = new Image();
        img.src = frameUrl(i);
        img.dataset.frameNum = String(i + 1);
        img.onload = () => {
          if (!initialLoaded && arrIdx === 0 && alive) {
            initialLoaded = true;
            setReady(true);
          }
        };
        return img;
      });
      framesRef.current = imgs;
    };

    if (typeof window !== "undefined" && "IntersectionObserver" in window && wrapRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            startLoading();
            if (observer) observer.disconnect();
          }
        },
        { rootMargin: "600px 0px" }
      );
      observer.observe(wrapRef.current);
    } else {
      const timer = setTimeout(startLoading, 300);
      return () => {
        alive = false;
        clearTimeout(timer);
      };
    }

    return () => {
      alive = false;
      if (observer) observer.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const renderImg = (img) => {
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : maxDpr);
      const w = Math.round(cw * dpr);
      const h = Math.round(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    };

    const draw = (i) => {
      const img = framesRef.current[i];
      if (!img || !img.complete || !img.naturalWidth) {
        const fallback = framesRef.current[0];
        if (fallback && fallback.complete && fallback.naturalWidth) {
          renderImg(fallback);
        }
        return;
      }
      renderImg(img);
    };

    const updateFromScroll = (forceRedraw = false) => {
      if (reduced) {
        draw(0);
        setCurrentFrame(1);
        setActiveCaption(0);
        return;
      }
      const r = wrap.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      if (total <= 0) {
        draw(0);
        return;
      }
      const progress = Math.min(1, Math.max(0, -r.top / total));
      const max = Math.max(0, framesRef.current.length - 1);
      const idx = Math.round(progress * max);
      if (idx !== currentRef.current || forceRedraw) {
        currentRef.current = idx;
        const loadedImg = framesRef.current[idx];
        const displayFrame = loadedImg?.dataset?.frameNum
          ? Number(loadedImg.dataset.frameNum)
          : Math.min(FRAME_COUNT, idx * stepRef.current + 1);
        setCurrentFrame(displayFrame);
        draw(idx);
      }
      let active = 0;
      for (let i = 0; i < CAPTIONS.length; i++) {
        if (progress >= CAPTIONS[i].at) active = i;
      }
      setActiveCaption(active);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateFromScroll(false));
    };

    const onResize = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateFromScroll(true));
    };

    draw(0);
    currentRef.current = 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [ready, maxDpr, isMobile, reduced]);

  if (reduced) {
    return (
      <section
        ref={wrapRef}
        className="relative overflow-x-clip border-y border-[#2E9BFF]/10 bg-[#03060C] py-16 sm:py-24"
        data-testid="scroll-sequence"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]">
            <canvas
              ref={canvasRef}
              role="presentation"
              aria-hidden="true"
              tabIndex={-1}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03060C]/80 via-transparent to-transparent" />
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {CAPTIONS.map((c, idx) => (
              <div
                key={c.kicker}
                className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/90 p-5 sm:p-6"
                data-testid={`sequence-caption-${idx}`}
              >
                <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                  {c.kicker}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-white sm:text-xl">
                  {c.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={wrapRef}
      className="relative overflow-x-clip bg-[#03060C]"
      style={{ height: `${effectiveLength}vh` }}
      data-testid="scroll-sequence"
    >
      {isMobile ? (
        /* Mobile responsive presentation: keeps full 16:9 animation uncropped with dedicated caption area */
        <div className="sticky top-0 flex h-[100dvh] min-h-[540px] flex-col justify-center gap-4 overflow-hidden px-4 pt-20 pb-6">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/25 bg-[#080E1A]/85 px-3 py-1 backdrop-blur-md">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
              <span className="font-mono2 text-[10px] tracking-widest text-slate-300">
                SIGNAL ENGINE
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/20 bg-[#080E1A]/85 px-3 py-1 backdrop-blur-md">
              <span className="font-mono2 text-[10px] tracking-widest text-slate-400">
                FRAME {String(currentFrame).padStart(3, "0")} / {FRAME_COUNT}
              </span>
            </div>
          </div>

          <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl border border-[#2E9BFF]/25 bg-[#060C18] shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
            <canvas
              ref={canvasRef}
              role="presentation"
              aria-hidden="true"
              tabIndex={-1}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03060C]/55 via-transparent to-transparent" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCaption}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/95 p-4 backdrop-blur-xl shadow-[0_12px_40px_rgba(3,6,12,0.85)]"
              data-testid={`sequence-caption-${activeCaption}`}
            >
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-2.5 py-0.5">
                <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                <span className="font-mono2 text-[10px] uppercase tracking-[0.2em] text-[#00F2FE]">
                  {CAPTIONS[activeCaption].kicker}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold leading-snug tracking-tight text-white">
                {CAPTIONS[activeCaption].title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {CAPTIONS[activeCaption].body}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        /* Desktop / Tablet full-bleed cinematic scroll sequence */
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            role="presentation"
            aria-hidden="true"
            tabIndex={-1}
            className="h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03060C] via-transparent to-[#03060C]/60 opacity-80" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#03060C] via-[#03060C]/60 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-full sm:w-1/2 bg-gradient-to-r from-[#03060C]/80 via-[#03060C]/30 to-transparent" />

          <div className="absolute top-24 right-8 lg:right-12 z-10 flex items-center gap-2.5 rounded-full border border-[#2E9BFF]/20 bg-[#03060C]/75 px-3.5 py-1 backdrop-blur-md">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
            <span className="font-mono2 text-[10px] tracking-widest text-slate-400">
              FRAME {String(currentFrame).padStart(3, "0")} / {FRAME_COUNT}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {activeCaption >= 0 && (
              <motion.div
                key={activeCaption}
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                style={{ y: parallaxY }}
                className="absolute bottom-16 lg:bottom-24 left-8 lg:left-12 max-w-lg"
                data-testid={`sequence-caption-${activeCaption}`}
              >
                <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/90 p-7 lg:p-8 backdrop-blur-xl shadow-[0_12px_40px_rgba(3,6,12,0.9)]">
                  <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3 py-0.5">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                    <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                      {CAPTIONS[activeCaption].kicker}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold leading-tight tracking-tight text-white lg:text-4xl">
                    {CAPTIONS[activeCaption].title}
                  </h3>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-300 lg:text-base">
                    {CAPTIONS[activeCaption].body}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
