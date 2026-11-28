export default function WorkflowAutomation() {
  const steps = [
    { name: "INGEST", detail: "PDF / API", color: "#2E9BFF", status: "active" },
    { name: "EXTRACT", detail: "LLM + Vision", color: "#00F2FE", status: "active" },
    { name: "VALIDATE", detail: "Schema + Rules", color: "#10B981", status: "active" },
    { name: "DISPATCH", detail: "ERP / CRM Sync", color: "#57B0FF", status: "complete" },
  ];

  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060C18] p-6 select-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="pulse-dot h-2 w-2 rounded-full bg-[#00F2FE]" />
          <span className="font-mono2 text-[11px] uppercase tracking-[0.22em] text-slate-400">
            pipeline.orchestrator
          </span>
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-[#00F2FE]/30 bg-[#00F2FE]/10 px-2.5 py-1">
          <span className="font-mono2 text-[10px] tracking-widest text-[#00F2FE]">99.4% AUTO-RESOLVED</span>
        </span>
      </div>

      {/* Pipeline visualization */}
      <div className="my-auto py-4">
        <div className="grid grid-cols-4 gap-2 relative">
          {/* Animated Connecting Line */}
          <div className="absolute top-1/2 left-4 right-4 h-0.5 -translate-y-1/2 bg-slate-800 -z-0">
            <div className="h-full w-full flow-beam" />
          </div>

          {steps.map((st, i) => (
            <div key={st.name} className="relative z-10 flex flex-col items-center text-center">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2E9BFF]/30 bg-[#0B132B] shadow-[0_0_15px_rgba(46,155,255,0.15)] transition-transform duration-300 hover:scale-110"
                style={{ animation: `chain-node 2.8s ease-in-out infinite`, animationDelay: `${i * 0.45}s` }}
              >
                <span className="font-mono2 text-xs font-bold text-white">0{i + 1}</span>
              </div>
              <span className="mt-2.5 font-mono2 text-[10px] font-semibold tracking-wider text-slate-200">
                {st.name}
              </span>
              <span className="font-mono2 text-[9px] text-slate-500">
                {st.detail}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Live Stream Logs */}
      <div className="space-y-1.5 rounded-lg border border-[#2E9BFF]/15 bg-[#03060C]/70 p-3 font-mono2 text-[10.5px]">
        <div className="flex items-center justify-between text-slate-500 text-[10px]">
          <span>STREAM MONITOR</span>
          <span className="text-[#10B981]">380ms avg latency</span>
        </div>
        <div className="text-slate-300 flex items-center gap-2">
          <span className="text-[#00F2FE]">✓</span>
          <span>Batch #4928 extracted: 48 line items reconciled</span>
        </div>
        <div className="text-slate-400 flex items-center gap-2">
          <span className="text-[#2E9BFF]">→</span>
          <span>Routed to NetSuite via secure webhook · 0 human touch</span>
        </div>
      </div>
    </div>
  );
}

