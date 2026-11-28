const DOC_LINES = [
  { w: "72%", d: 0 }, { w: "88%", d: 0.5 }, { w: "64%", d: 1.0 }, { w: "78%", d: 1.5 },
];

const VARIANTS = {
  default: {
    stream: "Retrieval-grounded answer composed from your documents, policies and tickets — evaluated before release.",
    sources: ["policy.pdf", "sla.docx", "tickets.csv"],
  },
  retail: {
    stream: "Reorder proposal drafted for 140 stores — balancing shelf capacity, lead times and demand curve.",
    sources: ["sales.csv", "suppliers.xlsx", "seasonality.v3"],
  },
  finance: {
    stream: "Income fields extracted and normalised — 3 fields flagged for human review, remainder auto-approved.",
    sources: ["payslip.pdf", "statement.pdf", "id.png"],
  },
};

export default function GenerativeWriter({ variant = "default" }) {
  const v = VARIANTS[variant] || VARIANTS.default;
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060C18] p-4 sm:p-5 select-none">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-slate-400">cortenex.assistant</span>
        <span className="rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-2.5 py-0.5 font-mono2 text-[10px] tracking-widest text-[#2E9BFF]">RAG PIPELINE</span>
      </div>

      <div className="my-auto py-1">
        <div className="space-y-1.5">
          {DOC_LINES.map((l, i) => (
            <div
              key={i}
              className="h-2 rounded-full bg-[#1A2647] motion-anim"
              style={{ width: l.w, transformOrigin: "left", animation: `doc-line 4.5s ease-in-out infinite`, animationDelay: `${l.d}s` }}
            />
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-[#2E9BFF]/20 bg-[#0B132B]/80 p-3">
          <p className="min-h-[2.4rem] text-[11px] sm:text-[12px] leading-relaxed text-slate-300">
            <span className="motion-anim inline-block overflow-hidden align-bottom whitespace-nowrap" style={{ animation: `typewriter 9s steps(60) infinite`, maxWidth: "100%" }}>
              {v.stream}
            </span>
            <span className="motion-anim ml-0.5 inline-block h-3 w-[2px] bg-[#00F2FE] align-middle" style={{ animation: `caret-blink 1s step-end infinite` }} />
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#2E9BFF]/10 pt-2">
            {v.sources.map((s, i) => (
              <span
                key={s}
                className="motion-anim inline-flex items-center gap-1 rounded-full border border-[#00F2FE]/25 bg-[#00F2FE]/5 px-2 py-0.5 font-mono2 text-[9.5px] text-[#00F2FE]"
                style={{ animation: `source-chip 9s ease-in-out infinite`, animationDelay: `${5.5 + i * 0.4}s` }}
              >
                <span className="h-1 w-1 rounded-full bg-[#00F2FE]" />
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#2E9BFF]/10 pt-2 font-mono2 text-[10px] tracking-wider text-slate-500">
        <span>grounding: 100% cited</span>
        <span className="text-[#00F2FE]">confidence: high</span>
      </div>
    </div>
  );
}
