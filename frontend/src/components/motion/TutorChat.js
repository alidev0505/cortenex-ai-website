export default function TutorChat() {
  return (
    <div className="flex h-full w-full flex-col bg-[#060C18] p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono2 text-[11px] uppercase tracking-[0.22em] text-slate-500">cortenex.tutor</span>
        <span className="rounded-full border border-[#2E9BFF]/30 bg-[#2E9BFF]/10 px-2.5 py-1 font-mono2 text-[11px] tracking-widest text-[#2E9BFF]">ALGEBRA II</span>
      </div>

      <div className="mt-5 flex-1 space-y-3">
        <div className="motion-anim ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm border border-[#2E9BFF]/25 bg-[#2E9BFF]/15 px-3.5 py-2.5 text-[11.5px] leading-snug text-slate-200" style={{ animation: `msg-in 12s ease-in-out infinite` }}>
          I'm stuck — how do I solve x² − 5x + 6 = 0?
        </div>

        <div className="motion-anim w-fit max-w-[88%] rounded-2xl rounded-bl-sm border border-[#00F2FE]/20 bg-[#0B132B]/80 px-3.5 py-2.5" style={{ animation: `msg-in 12s ease-in-out infinite`, animationDelay: "2.6s" }}>
          <div className="font-mono2 text-[8px] uppercase tracking-[0.2em] text-[#00F2FE]">tutor</div>
          <p className="mt-1 text-[11.5px] leading-snug text-slate-300">Good question to ask. What two numbers multiply to 6 and add to −5?</p>
        </div>

        <div className="motion-anim ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm border border-[#2E9BFF]/25 bg-[#2E9BFF]/15 px-3.5 py-2.5 text-[11.5px] leading-snug text-slate-200" style={{ animation: `msg-in 12s ease-in-out infinite`, animationDelay: "5.4s" }}>
          −2 and −3?
        </div>

        <div className="motion-anim w-fit rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 font-mono2 text-[11px] tracking-widest text-[#10B981]" style={{ animation: `hint-in 12s ease-in-out infinite`, animationDelay: "7.6s" }}>
          hint · factor, don't solve yet
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#2E9BFF]/10 pt-3 font-mono2 text-[11px] tracking-wider text-slate-500">
        <span>guides, never answers</span>
        <span className="text-[#00F2FE]">curriculum-aligned</span>
      </div>
    </div>
  );
}
