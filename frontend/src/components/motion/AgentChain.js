const NODES = [
  { icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", label: "TASK" },
  { icon: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z", label: "TOOL" },
  { icon: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", label: "AGENT" },
  { icon: "M9 12l2 2 4-4M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18", label: "APPROVE" },
  { icon: "M20 6L9 17l-5-5", label: "DONE" },
];
const X = [24, 96, 170, 244, 316];
const Y = [85, 38, 98, 42, 85];

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <path d={d} />
  </svg>
);

export default function AgentChain() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060C18] p-4 sm:p-5 select-none">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-slate-400">agent.runtime</span>
        <span className="flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          <span className="font-mono2 text-[10px] tracking-widest text-[#10B981]">EXECUTING</span>
        </span>
      </div>

      <div className="relative my-auto h-28 w-full">
        <svg viewBox="0 0 340 120" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
          {X.slice(0, -1).map((x, i) => (
            <g key={i}>
              <line x1={x + 11} y1={Y[i]} x2={X[i + 1] - 11} y2={Y[i + 1]} stroke="rgba(46,155,255,0.18)" strokeWidth="1.5" />
              <line
                x1={x + 11} y1={Y[i]} x2={X[i + 1] - 11} y2={Y[i + 1]}
                stroke="rgba(0,242,254,0.7)" strokeWidth="1.5" strokeDasharray="3 7"
                style={{ animation: `chain-dash 0.8s linear infinite`, animationDelay: `${i * 0.6}s`, opacity: 0.9 }}
              />
            </g>
          ))}
          {NODES.map((n, i) => (
            <g key={i}>
              <circle
                cx={X[i]} cy={Y[i]} r="13"
                fill={i === 2 ? "rgba(46,155,255,0.22)" : "rgba(11,19,43,0.9)"}
                stroke={i === 2 ? "#2E9BFF" : "rgba(46,155,255,0.4)"} strokeWidth="1.4"
                className="motion-anim"
                style={{ animation: `chain-node 2.6s ease-in-out infinite`, animationDelay: `${i * 0.55}s` }}
              />
            </g>
          ))}
        </svg>
        {NODES.map((n, i) => (
          <div
            key={n.label}
            className="absolute flex flex-col items-center gap-0.5"
            style={{ left: `${(X[i] / 340) * 100}%`, top: `${(Y[i] / 120) * 100}%`, transform: "translate(-50%, -50%)" }}
          >
            <span className={`motion-anim ${i === 2 ? "text-[#00F2FE]" : "text-[#2E9BFF]"}`} style={{ animation: `chain-node 2.6s ease-in-out infinite`, animationDelay: `${i * 0.55}s` }}>
              <Icon d={n.icon} />
            </span>
            <span className="mt-4 font-mono2 text-[8px] tracking-[0.2em] text-slate-500">{n.label}</span>
          </div>
        ))}
      </div>

      <div className="space-y-1 border-t border-[#2E9BFF]/10 pt-2 font-mono2 text-[10.5px] leading-relaxed">
        <div className="text-slate-500 truncate">{">"} planning subtasks … ok</div>
        <div className="text-[#2E9BFF] truncate">{">"} calling tool: crm.search(customer_id)</div>
        <div className="text-[#00F2FE] truncate">{">"} awaiting approval: refund $240.00</div>
      </div>
    </div>
  );
}
