import { useEffect, useRef } from "react";

const NODES = [
  [0.1, 0.25], [0.3, 0.12], [0.55, 0.2], [0.78, 0.35],
  [0.18, 0.55], [0.45, 0.5], [0.7, 0.62], [0.88, 0.7],
  [0.28, 0.82], [0.55, 0.85], [0.82, 0.9], [0.05, 0.75],
];
const LINKS = [[0,1],[1,2],[2,3],[0,4],[1,5],[2,5],[3,6],[4,5],[5,6],[6,7],[4,8],[5,9],[6,9],[7,10],[8,9],[9,10],[11,8],[11,4]];

export default function NodeField({ className = "" }) {
  const ref = useRef(null);
  const mouse = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    let t = 0;
    let visible = true;

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      canvas.width = width * (window.devicePixelRatio || 1);
      canvas.height = height * (window.devicePixelRatio || 1);
    };
    resize();
    window.addEventListener("resize", resize);

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        mouse.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      }
    };
    window.addEventListener("pointermove", onMove);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { threshold: 0.05 });
    io.observe(canvas);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible || !canvas.width || !canvas.height) return;

      t += 0.008;
      const W = canvas.width, H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.clearRect(0, 0, W, H);

      const pts = NODES.map(([nx, ny], i) => {
        const wob = Math.sin(t * 2 + i * 1.7) * 0.012;
        const wob2 = Math.cos(t * 1.6 + i * 2.3) * 0.012;
        const dx = (mouse.current.x - nx) * 0.025;
        const dy = (mouse.current.y - ny) * 0.025;
        return [(nx + wob + dx) * W, (ny + wob2 + dy) * H];
      });

      ctx.lineWidth = 1 * dpr;
      LINKS.forEach(([a, b], i) => {
        const pulse = (Math.sin(t * 3 + i) + 1) / 2;
        ctx.strokeStyle = `rgba(46, 155, 255, ${0.08 + pulse * 0.16})`;
        ctx.beginPath();
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
        ctx.stroke();
      });

      pts.forEach(([x, y], i) => {
        const r = (i % 3 === 0 ? 3.5 : 2.2) * dpr;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        glow.addColorStop(0, i % 4 === 0 ? "rgba(0,242,254,0.4)" : "rgba(46,155,255,0.4)");
        glow.addColorStop(1, "rgba(46,155,255,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 4 === 0 ? "#00F2FE" : "#2E9BFF";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="presentation"
      aria-hidden="true"
      tabIndex={-1}
      className={`h-full w-full ${className}`}
    />
  );
}
