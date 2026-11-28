import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";
import Logo from "./Logo";
import { SocialIconRow } from "./SocialIcons";

const LINKS = [
  { label: "Services", path: "/services" },
  { label: "Work", path: "/work" },
  { label: "About", path: "/about" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <motion.header
        initial={{ y: -70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50 border-b border-[#2E9BFF]/15 bg-[#03060C]/80 backdrop-blur-xl"
        data-testid="navbar"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-10">
          <Link to="/" className="flex items-center gap-3" data-testid="nav-logo" aria-label="Cortenex AI home">
            <Logo />
            <span className="font-display text-lg font-bold tracking-tight text-white">Cortenex AI</span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <NavLink
                key={l.path}
                to={l.path}
                data-testid={`nav-${l.label.toLowerCase()}-link`}
                className={({ isActive }) =>
                  `group relative text-sm transition-colors ${isActive ? "text-white" : "text-slate-400 hover:text-white"}`
                }
              >
                {l.label}
                <span
                  className={`absolute -bottom-1 left-0 h-px bg-[#2E9BFF] transition-all duration-300 ${
                    pathname === l.path ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </NavLink>
            ))}
            <Link
              to="/contact"
              data-testid="nav-contact-btn"
              className="group inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#03060C] shadow-[0_0_20px_rgba(255,255,255,0.25)] transition-all duration-300 hover:bg-slate-100 hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] active:scale-95"
            >
              Talk to us
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </nav>

          <button
            className="-mr-2 p-2 text-slate-300 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
            data-testid="nav-menu-open-btn"
            aria-label="Open menu"
          >
            <Menu size={24} />
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 z-[60] bg-[#03060C]/95 backdrop-blur-2xl md:hidden"
            data-testid="mobile-menu"
          >
            <div className="flex items-center justify-between px-6 py-4">
              <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
                <Logo size={32} />
                <span className="font-display text-lg font-bold tracking-tight text-white">Cortenex AI</span>
              </Link>
              <button onClick={() => setOpen(false)} data-testid="nav-menu-close-btn" aria-label="Close menu" className="-mr-2 p-2 text-slate-300 hover:text-white">
                <X size={26} />
              </button>
            </div>
            <nav className="flex flex-col gap-1 px-6 pt-8 pb-8 max-h-[calc(100svh-72px)] overflow-y-auto" aria-label="Mobile">
              {[...LINKS, { label: "Contact", path: "/contact" }].map((l, i) => (
                <motion.div
                  key={l.path}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * i, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    to={l.path}
                    onClick={() => setOpen(false)}
                    data-testid={`mobile-nav-${l.label.toLowerCase()}-link`}
                    className="block border-b border-[#2E9BFF]/15 py-4 font-display text-3xl font-bold tracking-tight text-slate-200 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </motion.div>
              ))}
              <div className="pt-8">
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-full bg-white py-3.5 text-center text-sm font-semibold text-[#03060C] shadow-[0_0_25px_rgba(255,255,255,0.35)] active:scale-95 transition-transform duration-150"
                >
                  Talk to us
                  <ArrowUpRight size={16} />
                </Link>
              </div>

              <div className="mt-8 border-t border-[#2E9BFF]/15 pt-7 pb-4 text-center">
                <div className="font-mono2 text-[10px] uppercase tracking-[0.2em] text-slate-400 mb-3">
                  Connect with Cortenex AI
                </div>
                <div className="flex justify-center">
                  <SocialIconRow size={16} />
                </div>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
