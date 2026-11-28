import { useEffect, useRef } from "react";

const TARGET_TEXT = "CORTENEX AI";
const HOLD_MS = 3400;     // stay assembled as CORTENEX AI
const SCATTER_MS = 950;   // burst/dissolve outward
const REFORM_MS = 1200;   // magnetically re-converge into CORTENEX AI

export default function ParticleHero({ maxDpr = 2 }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    let W = 0, H = 0;
    let particles = [];
    let ambientParticles = [];
    const mouse = { x: -9999, y: -9999, active: false };
    let visible = true;
    let t = 0;

    let phase = "hold";
    let phaseAt = performance.now();

    const getCenterY = () => {
      return H / 2;
    };

    const sampleText = (cx, cy) => {
      if (!W || !H || W <= 10 || H <= 10) return [];
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.floor(W));
      off.height = Math.max(1, Math.floor(H));
      const octx = off.getContext("2d");

      // Responsive font sizing tailored for the dedicated visual stage
      const fontSize = Math.min(W * 0.12, H * 0.16, 52 * dpr);
      octx.font = `800 ${fontSize}px "Bricolage Grotesque", -apple-system, sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillStyle = "#ffffff";

      const lineGap = fontSize * 0.62;
      octx.fillText("CORTENEX", cx, cy - lineGap);
      octx.fillText("AI", cx, cy + lineGap);

      const data = octx.getImageData(0, 0, Math.floor(W), Math.floor(H)).data;
      const step = Math.max(2, Math.floor(3.2 * dpr));
      const pts = [];
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          const idx = (Math.floor(y) * W + Math.floor(x)) * 4;
          if (data[idx + 3] > 120) {
            pts.push([x, y]);
          }
        }
      }
      return pts;
    };

    const buildParticles = () => {
      const cx = W / 2;
      const cy = getCenterY();
      const targetPts = sampleText(cx, cy);
      const count = targetPts.length;

      particles = [];
      for (let i = 0; i < count; i++) {
        const [tx, ty] = targetPts[i];
        const isCyan = Math.random() < 0.40;
        const isWhite = Math.random() < 0.25;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * Math.max(W, H) * 0.45;
        particles.push({
          homeX: tx,
          homeY: ty,
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2,
          c: isWhite ? "255, 255, 255" : isCyan ? "0, 242, 254" : "46, 155, 255",
          r: (Math.random() * 1.2 + 0.85) * dpr,
          o: Math.random() * Math.PI * 2,
        });
      }

      ambientParticles = [];
      const ambientCount = 35;
      for (let i = 0; i < ambientCount; i++) {
        ambientParticles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: (Math.random() * 1.0 + 0.5) * dpr,
          o: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.3 + 0.1,
          c: Math.random() < 0.5 ? "46, 155, 255" : "0, 242, 254",
        });
      }
    };

    const cycleLoop = () => {
      const now = performance.now();
      const elapsed = now - phaseAt;
      const cx = W / 2;
      const cy = getCenterY();

      if (phase === "hold" && elapsed > HOLD_MS) {
        phase = "scatter";
        phaseAt = now;
        for (const p of particles) {
          const a = Math.atan2(p.y - cy, p.x - cx) + (Math.random() - 0.5) * 1.2;
          const burst = (Math.random() * 3.5 + 2) * dpr;
          p.vx += Math.cos(a) * burst;
          p.vy += Math.sin(a) * burst;
        }
      } else if (phase === "scatter" && elapsed > SCATTER_MS) {
        phase = "reform";
        phaseAt = now;
      } else if (phase === "reform" && elapsed > REFORM_MS) {
        phase = "hold";
        phaseAt = now;
      }
    };

    const resize = () => {
      if (!canvas) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      W = cw * dpr;
      H = ch * dpr;
      canvas.width = W;
      canvas.height = H;
      buildParticles();
    };

    const onPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * dpr;
      mouse.y = (e.clientY - r.top) * dpr;
      mouse.active = true;
    };

    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.active = false;
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(canvas);

    const frame = () => {
      rafRef.current = requestAnimationFrame(frame);
      if (!visible || !W || !H || W <= 20 || H <= 20 || !Number.isFinite(W) || !Number.isFinite(H)) return;
      t += 0.008;

      cycleLoop();

      ctx.clearRect(0, 0, W, H);

      const cy = getCenterY();

      // 1. Ambient centered radial aura around CORTENEX AI
      const ambientRadius = Math.min(W, H) * 0.65;
      if (Number.isFinite(ambientRadius) && ambientRadius > 0 && Number.isFinite(cy)) {
        const ambientGrad = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, ambientRadius);
        ambientGrad.addColorStop(0, "rgba(46, 155, 255, 0.20)");
        ambientGrad.addColorStop(0.5, "rgba(0, 242, 254, 0.08)");
        ambientGrad.addColorStop(1, "rgba(3, 6, 12, 0)");
        ctx.fillStyle = ambientGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. Ambient floating stars
      for (const ap of ambientParticles) {
        const ax = ap.x + Math.sin(t * ap.speed + ap.o) * 12 * dpr;
        const ay = ap.y + Math.cos(t * ap.speed * 0.8 + ap.o) * 12 * dpr;
        const alpha = 0.2 + (Math.sin(t * 2 + ap.o) + 1) * 0.22;
        ctx.fillStyle = `rgba(${ap.c}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(ax, ay, ap.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Ambient animated light trails
      if (W > 50 && Number.isFinite(W) && Number.isFinite(cy)) {
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < 2; k++) {
          const yBase = cy + (k - 0.5) * 60 * dpr;
          const speed = 0.45 + k * 0.15;
          const span = W * 1.8;
          const xOff = span > 0 ? ((t * 65 * speed) % span) - W * 0.4 : 0;
          const x1 = xOff - W * 0.25;
          const x2 = xOff + W * 0.25;
          if (Number.isFinite(x1) && Number.isFinite(x2) && Number.isFinite(yBase)) {
            const grad = ctx.createLinearGradient(x1, 0, x2, 0);
            const col = k % 2 === 0 ? "46, 155, 255" : "0, 242, 254";
            grad.addColorStop(0, `rgba(${col}, 0)`);
            grad.addColorStop(0.5, `rgba(${col}, 0.06)`);
            grad.addColorStop(1, `rgba(${col}, 0)`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = (1.1 + k * 0.3) * dpr;
            ctx.beginPath();
            ctx.moveTo(x1, yBase);
            ctx.bezierCurveTo(
              xOff - W * 0.08, yBase + Math.sin(t * 2 + k) * 30 * dpr,
              xOff + W * 0.08, yBase - Math.sin(t * 1.5 + k * 2) * 30 * dpr,
              x2, yBase
            );
            ctx.stroke();
          }
        }
      }

      // 4. Primary "CORTENEX AI" Particles with vivid technological glow
      const repelR = 75 * dpr;
      const repelR2 = repelR * repelR;
      const pull = phase === "scatter" ? 0.005 : (phase === "reform" ? 0.055 : 0.040);

      const elapsed = performance.now() - phaseAt;
      const waveProgress = phase === "hold" ? (elapsed / HOLD_MS) : -1;
      const waveX = waveProgress >= 0 ? ((waveProgress * 1.6 - 0.3) * W) : -9999;
      const waveWidth = 80 * dpr;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dxT = p.homeX - p.x;
        const dyT = p.homeY - p.y;

        p.vx += dxT * pull;
        p.vy += dyT * pull;

        if (mouse.active) {
          const dxM = p.x - mouse.x;
          const dyM = p.y - mouse.y;
          const d2 = dxM * dxM + dyM * dyM;
          if (d2 < repelR2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const force = ((repelR - d) / repelR) * 2.8;
            p.vx += (dxM / d) * force;
            p.vy += (dyM / d) * force;
          }
        }

        p.vx *= 0.88;
        p.vy *= 0.88;
        p.x += p.vx + Math.sin(t * 2.8 + p.o) * 0.16 * dpr;
        p.y += p.vy + Math.cos(t * 2.4 + p.o) * 0.16 * dpr;

        const distHome = Math.hypot(p.homeX - p.x, p.homeY - p.y);
        const formed = Math.max(0, 1 - distHome / (50 * dpr));

        const distWave = Math.abs(p.x - waveX);
        const waveGlow = distWave < waveWidth ? (1 - distWave / waveWidth) : 0;

        // Vivid technological opacity within dedicated container
        let alpha = 0.55 + formed * 0.40 + waveGlow * 0.25;
        alpha = Math.min(1.0, alpha);

        ctx.fillStyle = waveGlow > 0.6 ? "#FFFFFF" : `rgba(${p.c}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + waveGlow * 0.4), 0, Math.PI * 2);
        ctx.fill();

        // Delicate constellation links
        if (i % 3 === 0 && formed > 0.7) {
          for (let j = i + 1; j < Math.min(i + 8, particles.length); j++) {
            const p2 = particles[j];
            const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < 26 * dpr) {
              ctx.strokeStyle = `rgba(46, 155, 255, ${(1 - dist / (26 * dpr)) * (0.25 + waveGlow * 0.35)})`;
              ctx.lineWidth = 0.7 * dpr;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        }
      }

      ctx.globalCompositeOperation = "source-over";
    };

    if (document.fonts) {
      document.fonts.ready.then(() => resize());
    } else {
      resize();
    }

    window.addEventListener("resize", resize);
    if (!reduced) {
      rafRef.current = requestAnimationFrame(frame);
      canvas.addEventListener("pointermove", onPointer);
      canvas.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(rafRef.current);
      io.disconnect();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [maxDpr]);

  return (
    <canvas
      ref={canvasRef}
      role="presentation"
      aria-hidden="true"
      tabIndex={-1}
      className="absolute inset-0 h-full w-full pointer-events-auto"
      data-testid="particle-hero-canvas"
    />
  );
}
