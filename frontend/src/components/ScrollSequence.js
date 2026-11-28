import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from "framer-motion";

const FRAME_COUNT = 238;
const frameUrl = (i) => `/sequence/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

const CAPTIONS = [
  { at: 0.0, kicker: "The Problem", title: "Every business runs on signals it can't see", body: "Data pours in from every system, but most of it never becomes a decision." },
  { at: 0.38, kicker: "The Method", title: "We turn raw signal into working intelligence", body: "Models trained on your data, engineered for production, measured on outcomes." },
  { at: 0.74, kicker: "The Result", title: "AI that earns its keep", body: "Systems your teams actually use, with numbers you can point to." },
];

export default function ScrollSequence({
  scrollLength = 320,
  maxDpr = 2,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const framesRef = useRef([]);
  const currentRef = useRef(-1);
  const rafRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(1);
  const [activeCaption, setActiveCaption] = useState(0);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const effectiveLength = isMobile ? 220 : scrollLength;

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end end"] });
  const parallaxY = useSpring(useTransform(scrollYProgress, [0, 1], [30, -30]), { stiffness: 60, damping: 20 });

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    const step = isMobile ? 2 : 1;
    const idxs = [];
    for (let i = 0; i < FRAME_COUNT; i += step) idxs.push(i);

    let alive = true;
    let initialLoaded = false;
    let observer = null;

    const startLoading = () => {
      if (!alive || framesRef.current.length > 0) return;
      const imgs = idxs.map((i, arrIdx) => {
        const img = new Image();
        img.src = frameUrl(i);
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

    // Defer 238 image downloads until section approaches viewport to optimize page speed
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
      const timer = setTimeout(startLoading, 1500);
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
  }, []);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");

    const draw = (i) => {
      const img = framesRef.current[i];
      if (!img || !img.complete || !img.naturalWidth) {
        // Fallback to first frame if current isn't ready
        const fallback = framesRef.current[0];
        if (fallback && fallback.complete && fallback.naturalWidth) {
          renderImg(fallback);
        }
        return;
      }
      renderImg(img);
    };

    const renderImg = (img) => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = canvas.clientWidth * dpr;
      const h = canvas.clientHeight * dpr;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const r = wrap.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const progress = Math.min(1, Math.max(0, -r.top / total));
        const max = framesRef.current.length - 1;
        const idx = Math.round(progress * max);
        if (idx !== currentRef.current) {
          currentRef.current = idx;
          setCurrentFrame(idx + 1);
          draw(idx);
        }
        let active = 0;
        for (let i = 0; i < CAPTIONS.length; i++) {
          if (progress >= CAPTIONS[i].at) active = i;
        }
        setActiveCaption(active);
      });
    };

    draw(0);
    currentRef.current = 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ready, maxDpr]);

  return (
    <section
      ref={wrapRef}
      className="relative"
      style={{ height: reduced ? "100vh" : `${effectiveLength}vh` }}
      data-testid="scroll-sequence"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          role="presentation"
          aria-hidden="true"
          tabIndex={-1}
          className="h-full w-full object-cover"
        />

        {/* Cinematic gradient overlays for text legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03060C] via-transparent to-[#03060C]/60 opacity-80" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#03060C] via-[#03060C]/60 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-full sm:w-1/2 bg-gradient-to-r from-[#03060C]/80 via-[#03060C]/30 to-transparent" />

        {/* Technical HUD telemetry overlay */}
        <div className="absolute top-20 sm:top-24 right-4 sm:right-12 z-10 flex items-center gap-2.5 rounded-full border border-[#2E9BFF]/20 bg-[#03060C]/75 px-3.5 py-1 backdrop-blur-md">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
          <span className="font-mono2 text-[9.5px] sm:text-[10px] tracking-widest text-slate-400">
            FRAME {String(currentFrame).padStart(3, "0")} / {FRAME_COUNT}
          </span>
        </div>

        {/* Captions */}
        <AnimatePresence mode="wait">
          {activeCaption >= 0 && (
            <motion.div
              key={activeCaption}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ y: parallaxY }}
              className="absolute bottom-10 sm:bottom-24 left-4 right-4 sm:left-12 sm:right-auto sm:max-w-lg"
              data-testid={`sequence-caption-${activeCaption}`}
            >
              <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A]/90 p-5 sm:p-8 backdrop-blur-xl shadow-[0_12px_40px_rgba(3,6,12,0.9)]">
                <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-3 py-0.5">
                  <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                  <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-[#00F2FE]">
                    {CAPTIONS[activeCaption].kicker}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                  {CAPTIONS[activeCaption].title}
                </h3>
                <p className="mt-3.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                  {CAPTIONS[activeCaption].body}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
