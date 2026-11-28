const SCENES = {
  warehouse: {
    cam: "vision.edge · cam-04",
    boxes: [
      { x: "12%", y: "18%", w: "26%", h: "30%", label: "tote · #A-4821", conf: "0.98", d: 0 },
      { x: "52%", y: "12%", w: "34%", h: "26%", label: "parcel · fragile", conf: "0.96", d: 1.2 },
      { x: "30%", y: "58%", w: "30%", h: "28%", label: "sku · 88-2214", conf: "0.99", d: 2.4 },
    ],
    sil: [
      { left: "14%", top: "20%", width: "22%", height: "26%" },
      { left: "54%", top: "14%", width: "30%", height: "22%" },
      { left: "32%", top: "60%", width: "26%", height: "24%" },
    ],
    statL: "3 objects tracked",
    statR: "defect rate 0.02%",
  },
  factory: {
    cam: "vision.edge · line-02",
    boxes: [
      { x: "8%", y: "30%", w: "20%", h: "34%", label: "part · ok", conf: "0.99", d: 0 },
      { x: "42%", y: "26%", w: "24%", h: "38%", label: "crack · 0.4mm", conf: "0.97", d: 1.4, hot: true },
      { x: "72%", y: "32%", w: "20%", h: "32%", label: "part · ok", conf: "0.98", d: 2.6 },
    ],
    sil: [
      { left: "10%", top: "32%", width: "16%", height: "30%" },
      { left: "44%", top: "28%", width: "20%", height: "34%" },
      { left: "74%", top: "34%", width: "16%", height: "28%" },
    ],
    statL: "belt speed 120 ppm",
    statR: "1 defect flagged",
  },
  fraud: {
    cam: "vision.stream · txn-live",
    boxes: [
      { x: "10%", y: "16%", w: "30%", h: "26%", label: "txn · verified", conf: "0.99", d: 0 },
      { x: "56%", y: "20%", w: "32%", h: "26%", label: "txn · flagged", conf: "0.94", d: 1.3, hot: true },
      { x: "28%", y: "58%", w: "34%", h: "26%", label: "device · known", conf: "0.97", d: 2.5 },
    ],
    sil: [
      { left: "12%", top: "18%", width: "26%", height: "22%" },
      { left: "58%", top: "22%", width: "28%", height: "22%" },
      { left: "30%", top: "60%", width: "30%", height: "22%" },
    ],
    statL: "2,412 txns/min",
    statR: "reason: velocity spike",
  },
};

export default function VisionScan({ scene = "warehouse" }) {
  const s = SCENES[scene] || SCENES.warehouse;
  return (
    <div className="relative flex h-full w-full flex-col bg-[#060C18] p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[11px] uppercase tracking-[0.22em] text-slate-500">{s.cam}</span>
        <span className="flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-1">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          <span className="font-mono2 text-[11px] tracking-widest text-[#10B981]">60 FPS</span>
        </span>
      </div>

      <div className="relative mt-4 flex-1 overflow-hidden rounded-lg border border-[#2E9BFF]/15 bg-[#040810]">
        {s.sil.map((b, i) => (
          <div key={i} className="absolute rounded-md bg-[#101B3D]/80" style={b} />
        ))}

        {/* scan line */}
        <div className="motion-anim absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-[#00F2FE]/10 to-transparent" style={{ animation: `scan-sweep 3.6s ease-in-out infinite` }} />
        <div className="motion-anim absolute inset-x-0 h-px bg-[#00F2FE]/50" style={{ animation: `scan-sweep 3.6s ease-in-out infinite` }} />

        {s.boxes.map((b, i) => (
          <div
            key={i}
            className={`motion-anim absolute border ${b.hot ? "border-[#FF5F57]/90" : "border-[#00F2FE]/80"}`}
            style={{ left: b.x, top: b.y, width: b.w, height: b.h, animation: `det-box 4.8s ease-in-out infinite`, animationDelay: `${b.d}s` }}
          >
            <span className={`absolute -top-5 left-0 whitespace-nowrap rounded-sm px-1.5 py-0.5 font-mono2 text-[8px] font-bold tracking-wide ${b.hot ? "bg-[#FF5F57] text-white" : "bg-[#00F2FE] text-[#03060C]"}`}>
              {b.label} · {b.conf}
            </span>
            <span className={`absolute -left-px -top-px h-2 w-2 border-l-2 border-t-2 ${b.hot ? "border-[#FF5F57]" : "border-[#00F2FE]"}`} />
            <span className={`absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 ${b.hot ? "border-[#FF5F57]" : "border-[#00F2FE]"}`} />
          </div>
        ))}

        <span className="absolute bottom-2 right-2 font-mono2 text-[8px] tracking-widest text-slate-600">REC ● 00:14:52:09</span>
      </div>

      <div className="flex items-center justify-between pt-3 font-mono2 text-[11px] tracking-wider text-slate-500">
        <span>{s.statL}</span>
        <span className="text-[#00F2FE]">{s.statR}</span>
      </div>
    </div>
  );
}
