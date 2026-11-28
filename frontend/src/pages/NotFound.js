import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import SEO from "../components/SEO";

export default function NotFound() {
  return (
    <main id="main" data-testid="not-found-page" className="flex min-h-[80svh] items-center">
      <SEO
        title="Page Not Found — Cortenex AI"
        description="The page you are looking for does not exist. Browse Cortenex AI case studies, services, and software engineering solutions."
        canonical="/404"
      />
      <div className="mx-auto w-full max-w-3xl px-6 py-40 sm:px-10">
        <p className="font-mono2 text-sm text-slate-500">404</p>
        <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          That page doesn't exist
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
          The link may be out of date or mistyped. Head back to the main pages and you'll find what you were after.
        </p>
        <div className="mt-9 flex flex-wrap gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 rounded-full bg-[#2E9BFF] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#57B0FF] hover:shadow-[0_10px_28px_-8px_rgba(46,155,255,0.55)] active:scale-95"
          >
            Back to home
            <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
          <Link
            to="/work"
            className="inline-flex items-center gap-2 rounded-full border border-[#2E9BFF]/30 px-7 py-3.5 text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-[#2E9BFF]/70 hover:bg-[#2E9BFF]/10 active:scale-95"
          >
            See our work
          </Link>
        </div>
      </div>
    </main>
  );
}
