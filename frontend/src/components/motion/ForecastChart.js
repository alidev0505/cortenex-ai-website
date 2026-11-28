const LINE = "M0 150 C40 146 45 128 80 134 S120 108 160 116 S205 84 245 92 S290 62 330 70 S390 40 430 48 S490 22 540 26";
const AREA = `${LINE} L540 180 L0 180 Z`;
const BAND_TOP = "M0 138 C40 134 45 114 80 121 S120 92 160 101 S205 66 245 76 S290 44 330 54 S390 20 430 31 S490 2 540 8";
const BAND_BOTTOM = "M0 162 C40 158 45 142 80 147 S120 124 160 131 S205 102 245 108 S290 80 330 86 S390 60 430 65 S490 42 540 44";

export default function ForecastChart() {
  return (
    <div className="flex h-full w-full flex-col bg-[#060C18] p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[11px] uppercase tracking-[0.22em] text-slate-500">demand.forecast · 14d horizon</span>
        <span className="rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-2.5 py-1 font-mono2 text-[11px] tracking-widest text-[#2E9BFF]">MAPE 6.2%</span>
      </div>

      <div className="relative flex-1">
        <svg viewBox="0 0 540 190" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="fcFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#2E9BFF" stopOpacity="0.3" />
              <stop offset="1" stopColor="#2E9BFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[40, 85, 130].map((y) => (
            <line key={y} x1="0" y1={y} x2="540" y2={y} stroke="rgba(46,155,255,0.08)" strokeWidth="1" />
          ))}
          <path d={`${BAND_TOP} L540 44 ${BAND_BOTTOM.replace("M0 162", "L540 44 L0 162")}`} fill="rgba(0,242,254,0.06)" className="motion-anim" style={{ animation: `band-breathe 4s ease-in-out infinite` }} />
          <path d={AREA} fill="url(#fcFill)" />
          <path
            d={LINE}
            fill="none" stroke="#2E9BFF" strokeWidth="2.5" strokeLinecap="round"
            pathLength="100" strokeDasharray="100" strokeDashoffset="100"
            className="motion-anim"
            style={{ animation: `chart-draw 5s cubic-bezier(0.4,0,0.2,1) infinite` }}
          />
          <circle r="4.5" fill="#00F2FE" className="motion-anim" style={{ offsetPath: `path('${LINE}')`, animation: `dot-path 5s cubic-bezier(0.4,0,0.2,1) infinite` }} />
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-[#2E9BFF]/10 pt-3">
        {[["P50 forecast", "text-slate-400"], ["confidence band", "text-[#00F2FE]"], ["auto-retrained nightly", "text-slate-500"]].map(([t, c]) => (
          <span key={t} className={`font-mono2 text-[11px] tracking-wider ${c}`}>{t}</span>
        ))}
      </div>
    </div>
  );
}
