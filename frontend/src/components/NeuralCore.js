import React, { useEffect, useRef } from "react";
import logoImg from "./cortenex_logo.png";

/**
 * Solution 2: Interactive 3D Neural Particle Core & Logo Reactor
 * - 3D Spherical Fibonacci Lattice
 * - Dual tilted orbital rings inspired by the Cortenex AI celestial swoosh
 * - Orbiting beacon star with dynamic lens flare
 * - Interactive 3D mouse tilt with smooth inertia
 */
export default function NeuralCore({ maxDpr = 2 }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    let W = 0;
    let H = 0;
    let visible = true;
    let t = 0;

    // 3D Rotation State
    let angleY = 0;
    let angleX = 0.25;
    let targetAngleX = 0.25;
    let targetAngleY = 0;
    const mouse = { x: 0, y: 0, active: false };

    // Generate 3D Spherical Fibonacci Lattice Nodes
    const SPHERE_NODES = 320;
    const spherePoints = [];
    for (let i = 0; i < SPHERE_NODES; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / SPHERE_NODES);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const isCyan = Math.random() < 0.45;
      const isWhite = Math.random() < 0.25;
      spherePoints.push({
        x0: Math.cos(theta) * Math.sin(phi),
        y0: Math.sin(theta) * Math.sin(phi),
        z0: Math.cos(phi),
        color: isWhite ? "255, 255, 255" : isCyan ? "0, 242, 254" : "46, 155, 255",
        r: Math.random() * 1.3 + 1.0,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }

    // Generate Cortenex Celestial Swoosh Ring Nodes
    const RING_NODES = 110;
    const ringPoints = [];
    for (let i = 0; i < RING_NODES; i++) {
      const u = (i / RING_NODES) * Math.PI * 2;
      const isCyan = i % 2 === 0;
      ringPoints.push({
        u,
        color: isCyan ? "0, 242, 254" : "46, 155, 255",
        r: (Math.random() * 1.1 + 0.8),
        trailOffset: Math.random() * 0.1,
      });
    }

    const resize = () => {
      if (!canvas) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      W = cw * dpr;
      H = ch * dpr;
      canvas.width = W;
      canvas.height = H;
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetAngleY = nx * 0.65;
      targetAngleX = -ny * 0.45 + 0.25;
      mouse.active = true;
    };

    const onPointerLeave = () => {
      targetAngleX = 0.25;
      targetAngleY = 0;
      mouse.active = false;
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(canvas);

    const frame = () => {
      rafRef.current = requestAnimationFrame(frame);
      if (!visible || !W || !H || W <= 20 || H <= 20 || !Number.isFinite(W) || !Number.isFinite(H)) return;

      t += 0.016;

      // Smooth camera interpolation
      angleY += 0.006 + (targetAngleY - angleY) * 0.05;
      angleX += (targetAngleX - angleX) * 0.05;

      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2;
      const baseRadius = Math.min(W, H) * 0.32;
      const fov = baseRadius * 3.8;

      // 1. Central Ambient Glow
      const centerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 1.6);
      centerGrad.addColorStop(0, "rgba(0, 242, 254, 0.18)");
      centerGrad.addColorStop(0.35, "rgba(46, 155, 255, 0.08)");
      centerGrad.addColorStop(1, "rgba(3, 6, 12, 0)");
      ctx.fillStyle = centerGrad;
      ctx.fillRect(0, 0, W, H);

      // Precalculate trig for 3D rotation
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      // 2. Project Sphere Points
      const projectedSphere = [];
      for (let i = 0; i < spherePoints.length; i++) {
        const pt = spherePoints[i];
        const pulse = 1 + Math.sin(t * 2.5 + pt.pulseOffset) * 0.04;
        const R = baseRadius * pulse;

        const x = pt.x0 * R;
        const y = pt.y0 * R;
        const z = pt.z0 * R;

        // Rotate Y
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        // Rotate X
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const scale = fov / (fov + z2);
        const px = cx + x1 * scale;
        const py = cy + y2 * scale;
        const depthNorm = (z2 + baseRadius) / (baseRadius * 2); // 0 (far) to 1 (near)

        projectedSphere.push({
          px,
          py,
          z2,
          scale,
          depthNorm,
          color: pt.color,
          r: pt.r * scale * dpr,
        });
      }

      // Sort by depth (back to front) for accurate rendering
      projectedSphere.sort((a, b) => b.z2 - a.z2);

      // Draw constellation lines between close near points
      ctx.lineWidth = 0.7 * dpr;
      for (let i = 0; i < projectedSphere.length; i++) {
        const p1 = projectedSphere[i];
        if (p1.depthNorm < 0.45) continue; // only connect front facing points
        for (let j = i + 1; j < Math.min(i + 7, projectedSphere.length); j++) {
          const p2 = projectedSphere[j];
          if (p2.depthNorm < 0.45) continue;
          const dist = Math.hypot(p1.px - p2.px, p1.py - p2.py);
          if (dist < 32 * dpr) {
            const alpha = (1 - dist / (32 * dpr)) * (p1.depthNorm * 0.28);
            ctx.strokeStyle = `rgba(46, 155, 255, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            ctx.stroke();
          }
        }
      }

      // Draw sphere particles
      for (let i = 0; i < projectedSphere.length; i++) {
        const p = projectedSphere[i];
        const alpha = 0.2 + p.depthNorm * 0.75;
        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, Math.max(0.7 * dpr, p.r), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Cortenex Celestial Swoosh Ring (Tilted Oval with Orbiting Beacon Star)
      const ringRadiusX = baseRadius * 1.48;
      const ringRadiusY = baseRadius * 0.55;
      const ringTilt = 0.48; // inclination angle

      const ringCosT = Math.cos(ringTilt);
      const ringSinT = Math.sin(ringTilt);

      const projectedRing = [];
      for (let i = 0; i < ringPoints.length; i++) {
        const pt = ringPoints[i];
        const u = pt.u + t * 0.6; // rotating around the ring
        const rx = Math.cos(u) * ringRadiusX;
        const ry = Math.sin(u) * ringRadiusY;

        // Apply ring inclination tilt
        const xTilt = rx * ringCosT - ry * ringSinT;
        const yTilt = rx * ringSinT + ry * ringCosT;
        const zTilt = Math.sin(u) * baseRadius * 0.35;

        // Rotate with main 3D matrix
        const x1 = xTilt * cosY - zTilt * sinY;
        const z1 = xTilt * sinY + zTilt * cosY;
        const y2 = yTilt * cosX - z1 * sinX;
        const z2 = yTilt * sinX + z1 * cosX;

        const scale = fov / (fov + z2);
        const px = cx + x1 * scale;
        const py = cy + y2 * scale;
        const depthNorm = (z2 + ringRadiusX) / (ringRadiusX * 2);

        projectedRing.push({ px, py, z2, scale, depthNorm, color: pt.color, r: pt.r * scale * dpr });
      }

      // Render Ring Points
      for (let i = 0; i < projectedRing.length; i++) {
        const p = projectedRing[i];
        const alpha = 0.3 + p.depthNorm * 0.68;
        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Orbiting Beacon Star (Apex of the Cortenex Logo Swoosh)
      const starU = t * 0.6;
      const sRx = Math.cos(starU) * ringRadiusX;
      const sRy = Math.sin(starU) * ringRadiusY;
      const sXTilt = sRx * ringCosT - sRy * ringSinT;
      const sYTilt = sRx * ringSinT + sRy * ringCosT;
      const sZTilt = Math.sin(starU) * baseRadius * 0.35;

      const sx1 = sXTilt * cosY - sZTilt * sinY;
      const sz1 = sXTilt * sinY + sZTilt * cosY;
      const sy2 = sYTilt * cosX - sz1 * sinX;
      const sz2 = sYTilt * sinX + sz1 * cosX;

      const starScale = fov / (fov + sz2);
      const starPx = cx + sx1 * starScale;
      const starPy = cy + sy2 * starScale;
      const starDepth = (sz2 + ringRadiusX) / (ringRadiusX * 2);

      // Star Lens Flare & Corona
      if (starDepth > 0.35) {
        const flareR = (16 + Math.sin(t * 8) * 3) * starScale * dpr;

        // Soft radial glow
        const starGrad = ctx.createRadialGradient(starPx, starPy, 0, starPx, starPy, flareR * 2.2);
        starGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        starGrad.addColorStop(0.25, "rgba(0, 242, 254, 0.8)");
        starGrad.addColorStop(0.65, "rgba(46, 155, 255, 0.25)");
        starGrad.addColorStop(1, "rgba(3, 6, 12, 0)");
        ctx.fillStyle = starGrad;
        ctx.beginPath();
        ctx.arc(starPx, starPy, flareR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 4-point Diamond Flare Spikes
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(starPx - flareR * 1.8, starPy);
        ctx.lineTo(starPx + flareR * 1.8, starPy);
        ctx.moveTo(starPx, starPy - flareR * 1.8);
        ctx.lineTo(starPx, starPy + flareR * 1.8);
        ctx.stroke();

        // Bright white center point
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(starPx, starPy, 3.2 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (document.fonts) {
      document.fonts.ready.then(() => resize());
    } else {
      resize();
    }

    window.addEventListener("resize", resize);
    rafRef.current = requestAnimationFrame(frame);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);

    return () => {
      cancelAnimationFrame(rafRef.current);
      io.disconnect();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [maxDpr]);

  return (
    <div className="relative h-full w-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        role="presentation"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full pointer-events-auto"
        data-testid="neural-core-canvas"
      />
      {/* Central Brand Reactor Core Badge */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center justify-center">
        <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-white/20 bg-[#03060C]/75 p-2 backdrop-blur-xl shadow-[0_0_35px_rgba(0,242,254,0.35)]">
          <img src={logoImg} alt="Cortenex AI emblem" className="h-full w-full object-contain" />
        </div>
      </div>
    </div>
  );
}

