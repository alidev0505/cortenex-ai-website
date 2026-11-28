import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import Logo from "./Logo";
import { API, SERVICES } from "../data/content";
import { SocialIconRow } from "./SocialIcons";
import { trackCroEvent } from "../lib/croTracker";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!email) return;
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/newsletter`, { email });
      if (data?.status === "already_subscribed") {
        toast.info("You're already subscribed to our newsletter.");
      } else if (data?.status === "subscribed") {
        toast.success("Subscribed — see you in the next field notes.");
        trackCroEvent("newsletter_submit", "footer-newsletter");
        setEmail("");
      } else {
        toast.error("Subscription could not be confirmed. Please try again.");
      }
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Failed to subscribe. Please check your email and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="border-t border-[#2E9BFF]/10 bg-[#040810]" data-testid="footer">
      <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12">
          <div>
            <Link to="/" className="flex items-center gap-3 group" data-testid="footer-logo">
              <Logo size={36} />
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold tracking-tight text-white leading-none">Cortenex AI</span>
                <span className="font-mono2 text-[8.5px] uppercase tracking-[0.22em] text-[#00F2FE] mt-1 transition-colors group-hover:text-white">
                  AUTOMATION · INNOVATION · GROWTH
                </span>
              </div>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Applied AI and software engineering for companies that need results they can measure.
            </p>
            <form onSubmit={subscribe} className="mt-6 flex flex-col xs:flex-row max-w-sm gap-2" data-testid="newsletter-form">
              <input
                type="email"
                aria-label="Email address"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email for monthly notes"
                data-testid="newsletter-email-input"
                className="w-full rounded-lg border border-white/15 bg-[#0B132B]/80 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 transition-all focus:border-white/50"
              />
              <button
                type="submit"
                disabled={busy}
                aria-label="Subscribe to newsletter"
                data-testid="newsletter-submit-btn"
                className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#03060C] shadow-[0_0_15px_rgba(255,255,255,0.25)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_25px_rgba(255,255,255,0.5)] active:scale-95 disabled:opacity-50"
              >
                {busy ? "…" : "Subscribe"}
              </button>
            </form>
          </div>

          <div>
            <h4 className="font-mono2 text-[12px] uppercase tracking-[0.2em] text-slate-500">Services</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SERVICES.map((s) => (
                <li key={s.id}>
                  <Link to={`/services#${s.id}`} className="text-slate-400 transition-colors hover:text-white" data-testid={`footer-svc-${s.id}`}>
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono2 text-[12px] uppercase tracking-[0.2em] text-slate-500">Company</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/about" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-about-link">About us</Link></li>
              <li><Link to="/about#process" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-process-link">How we work</Link></li>
              <li><Link to="/work" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-work-link">Case studies</Link></li>
              <li><Link to="/contact" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-contact-link">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono2 text-[12px] uppercase tracking-[0.2em] text-slate-500">Get in touch</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href="mailto:hello@cortenexai.com" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-email-link">hello@cortenexai.com</a></li>
              <li><a href="mailto:cortenexai@gmail.com" className="text-slate-400 transition-colors hover:text-white">cortenexai@gmail.com</a></li>
              <li><a href="https://wa.me/923394092291" target="_blank" rel="noopener noreferrer" onClick={() => trackCroEvent("whatsapp_click", "footer-whatsapp")} className="text-slate-400 transition-colors hover:text-[#00F2FE]">WhatsApp: +92 339 4092291</a></li>
              <li><span className="text-slate-500 text-xs">Karachi, Pakistan</span></li>
              <li><Link to="/contact" className="text-slate-400 transition-colors hover:text-white" data-testid="footer-start-link">Start a project</Link></li>
              <li className="pt-2">
                <SocialIconRow size={15} />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start gap-4 border-t border-[#2E9BFF]/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span data-testid="footer-copyright">© {new Date().getFullYear()} Cortenex AI. All rights reserved.</span>
          <div className="flex items-center gap-2">
            <span className="font-mono2 text-[10px] uppercase tracking-[0.18em] text-slate-500 mr-1 hidden sm:inline">Connect:</span>
            <SocialIconRow size={14} />
          </div>
        </div>
      </div>
    </footer>
  );
}
