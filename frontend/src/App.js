import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Lenis from "lenis";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Toaster } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Home from "@/pages/Home";
import Services from "@/pages/Services";
import Work from "@/pages/Work";
import CaseStudy from "@/pages/CaseStudy";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import NotFound from "@/pages/NotFound";
import AdminRoutes from "@/admin/AdminRoutes";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { trackCroEvent } from "@/lib/croTracker";

const SITE = "Cortenex AI";
const TITLES = {
  "/": `${SITE} — AI Automation, Agents & Custom Software | Karachi, Pakistan`,
  "/services": `AI Automation, Agents, Custom Software & Websites — ${SITE}`,
  "/work": `Case Studies & Portfolio — AI Automation Projects | ${SITE}`,
  "/about": `About ${SITE} — AI Engineering Team | Karachi, Pakistan`,
  "/contact": `Contact ${SITE} — Start Your AI Automation Project`,
};

function useLenis() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    window.__lenis = lenis;
    let raf;
    const loop = (t) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);
}

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith("/admin")) {
      trackCroEvent("page_view", "", pathname);
    }
    if (!hash) {
      if (window.__lenis) {
        window.__lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }
  }, [pathname, hash]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/work" element={<Work />} />
          <Route path="/work/:slug" element={<CaseStudy />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function AppContent() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[#03060C] text-slate-50">
        <Routes>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="grain min-h-screen bg-[#03060C] text-slate-50 flex flex-col justify-between">
      <a href="#main" className="skip-link">Skip to content</a>
      <Navbar />
      <div className="flex-1">
        <AnimatedRoutes />
      </div>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

function App() {
  useLenis();
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollTop />
        <AppContent />
      </BrowserRouter>
      <Toaster theme="dark" position="bottom-right" toastOptions={{ style: { background: "#0B132B", border: "1px solid rgba(46,155,255,0.3)", color: "#F8FAFC" } }} />
    </MotionConfig>
  );
}

export default App;
