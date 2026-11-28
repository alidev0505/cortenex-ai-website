import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./Reveal";
import NodeField from "./NodeField";
import { trackCroEvent } from "../lib/croTracker";

export default function CtaBanner({
  title = "Have a problem that data should be able to solve?",
  text = "Share a few details and an engineer, not a salesperson, will reply within two working days.",
  cta = "Start a conversation"
}) {
  return (
    <section className="relative overflow-hidden border-t border-[#2E9BFF]/15 py-24 sm:py-32" data-testid="cta-banner">
      <NodeField className="pointer-events-none absolute inset-0 opacity-45" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_circle_at_50%_120%,rgba(46,155,255,0.22),transparent_65%)]" />
      <div className="relative z-10 mx-auto max-w-4xl px-6 text-center sm:px-10">
        <Reveal>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1 backdrop-blur-md">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />
            <span className="font-mono2 text-[11px] uppercase tracking-[0.2em] text-white">
              Start an engagement
            </span>
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl text-white">
            {title}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-slate-300 sm:text-lg leading-relaxed">
            {text}
          </p>
          <Link
            to="/contact"
            data-testid="cta-banner-btn"
            onClick={() => trackCroEvent(cta.toLowerCase().includes("discovery") ? "discovery_call_click" : "service_cta_click", "cta-banner")}
            className="group mt-9 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-semibold text-[#03060C] shadow-[0_0_30px_rgba(255,255,255,0.35)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_45px_rgba(255,255,255,0.65)] hover:scale-[1.02] active:scale-95"
          >
            {cta}
            <ArrowUpRight size={17} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
