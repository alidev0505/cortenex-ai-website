const LINES = [
  { segs: [["$ ", "text-slate-500"], ["cortenex deploy --prod", "text-slate-200"]] },
  { segs: [["▸ building ", "text-slate-500"], ["web", "text-[#2E9BFF]"], [" … ", "text-slate-500"], ["done in 8.4s", "text-[#10B981]"]] },
  { segs: [["▸ running tests ", "text-slate-500"], ["(148 passed)", "text-[#10B981]"]] },
  { segs: [["▸ pushing image ", "text-slate-500"], ["registry.cortenex/app:1.4.2", "text-[#2E9BFF]"]] },
  { segs: [["✓ live at ", "text-[#10B981]"], ["https://app.cortenexai.com", "text-[#00F2FE]"]] },
];

export default function TerminalDeploy() {
  return (
    <div className="flex h-full w-full flex-col bg-[#060C18] p-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]/70" />
        </div>
        <span className="font-mono2 text-[11px] uppercase tracking-[0.22em] text-slate-500">deploy.sh — zsh</span>
      </div>

      <div className="mt-4 flex-1 space-y-2.5 overflow-hidden rounded-lg border border-[#2E9BFF]/15 bg-[#03060C] p-4 font-mono2 text-[12px] leading-relaxed">
        {LINES.map((l, i) => (
          <div key={i} className="motion-anim whitespace-nowrap" style={{ animation: `term-line 10s step-end infinite`, animationDelay: `${i * 1.1}s` }}>
            {l.segs.map(([t, c], j) => <span key={j} className={c}>{t}</span>)}
          </div>
        ))}
        <div className="motion-anim" style={{ animation: `term-line 10s step-end infinite`, animationDelay: "6.2s" }}>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1A2647]">
            <div className="motion-anim h-full rounded-full bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE]" style={{ animation: `progress-fill 3.4s cubic-bezier(0.4,0,0.2,1) infinite`, animationDelay: "6.4s", transformOrigin: "left" }} />
          </div>
        </div>
        <div className="motion-anim" style={{ animation: `caret-blink 1s step-end infinite` }}>
          <span className="text-slate-500">$ </span>
          <span className="inline-block h-3 w-[7px] bg-slate-400 align-middle" />
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 font-mono2 text-[11px] tracking-wider text-slate-500">
        <span>ci / release-1.4.2</span>
        <span className="text-[#10B981]">zero downtime</span>
      </div>
    </div>
  );
}
