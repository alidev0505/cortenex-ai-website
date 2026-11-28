const FIELDS = [
  { k: "SYMPTOMS", v: "intermittent chest tightness, 3 days, worse on exertion", d: 3.2 },
  { k: "PLAN", v: "ECG today · troponin panel · monitor vital metrics", d: 4.4 },
];

export default function ClinicalScribe() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060C18] p-4 sm:p-5 select-none">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-slate-400">cortenex.scribe</span>
        <span className="motion-anim flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5" style={{ animation: `signoff-pulse 11s ease-in-out infinite`, animationDelay: "7.5s" }}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          <span className="font-mono2 text-[10px] tracking-widest text-[#10B981]">SIGNED · DR. RAMAN</span>
        </span>
      </div>

      <div className="my-auto py-1 space-y-2">
        <div className="rounded-lg border border-[#2E9BFF]/15 bg-[#0B132B]/60 p-2.5">
          <div className="font-mono2 text-[10px] uppercase tracking-[0.2em] text-slate-500">visit transcript</div>
          <p className="mt-1 min-h-[1.8rem] text-[11px] sm:text-[11.5px] leading-relaxed text-slate-400">
            <span className="motion-anim inline-block overflow-hidden align-bottom whitespace-nowrap" style={{ animation: `typewriter 11s steps(48) infinite`, maxWidth: "100%" }}>
              Patient reports chest tightness for three days, worse on stairs…
            </span>
            <span className="motion-anim ml-0.5 inline-block h-3 w-[2px] bg-[#00F2FE] align-middle" style={{ animation: `caret-blink 1s step-end infinite` }} />
          </p>
        </div>

        {FIELDS.map((f) => (
          <div key={f.k} className="motion-anim rounded-lg border border-[#2E9BFF]/15 bg-[#0B132B]/40 px-3 py-2" style={{ animation: `field-in 11s ease-in-out infinite`, animationDelay: `${f.d}s` }}>
            <div className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-[#00F2FE]" />
              <span className="font-mono2 text-[10px] uppercase tracking-[0.18em] text-[#00F2FE]">{f.k}</span>
            </div>
            <p className="mt-0.5 text-[11px] sm:text-[11.5px] leading-snug text-slate-300">{f.v}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[#2E9BFF]/10 pt-2 font-mono2 text-[10px] tracking-wider text-slate-500">
        <span>phi: de-identified</span>
        <span className="text-[#00F2FE]">draft ready for review</span>
      </div>
    </div>
  );
}
