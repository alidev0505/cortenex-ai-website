import React, { useState } from "react";
import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  Mail,
  Inbox,
  Globe,
  Sparkles,
  HelpCircle,
  Gauge,
  TrendingUp,
  SlidersHorizontal,
  ScrollText,
  HeartPulse,
  UserCog,
  ExternalLink,
  LogOut,
  Shield,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext";
import Logo from "@/components/Logo";
import SEO from "@/components/SEO";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Business Management",
    items: [
      { label: "Portfolio", to: "/admin/projects", icon: Briefcase, exact: false },
      { label: "Enquiries / Leads", to: "/admin/enquiries", icon: Inbox, exact: false },
      { label: "Newsletter", to: "/admin/newsletter", icon: Mail, exact: false },
    ],
  },
  {
    title: "Website Management",
    items: [
      { label: "SEO & Metadata", to: "/admin/seo", icon: Globe, exact: false },
    ],
  },
  {
    title: "Search & Growth",
    items: [
      { label: "GEO (AI Visibility)", to: "/admin/growth/geo", icon: Sparkles, exact: false },
      { label: "AEO (FAQs & Answers)", to: "/admin/growth/aeo", icon: HelpCircle, exact: false },
      { label: "SXO (Speed & UX)", to: "/admin/growth/sxo", icon: Gauge, exact: false },
      { label: "CRO (Conversions)", to: "/admin/growth/cro", icon: TrendingUp, exact: false },
      { label: "Page Optimizer", to: "/admin/growth/optimizer", icon: SlidersHorizontal, exact: false },
    ],
  },
  {
    title: "System & Account",
    items: [
      { label: "Activity Logs", to: "/admin/logs", icon: ScrollText, exact: false },
      { label: "System Health", to: "/admin/health", icon: HeartPulse, exact: false },
      { label: "Account Settings", to: "/admin/account", icon: UserCog, exact: false },
    ],
  },
];

export default function AdminLayout() {
  const { adminUser, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  const isActive = (item) => {
    if (item.exact) {
      return location.pathname === item.to;
    }
    return location.pathname.startsWith(item.to);
  };

  return (
    <div className="flex min-h-screen bg-[#03060C] text-slate-100 font-sans antialiased selection:bg-[#2E9BFF]/30">
      <SEO title="Admin CMS — Cortenex AI" robots="noindex, nofollow" />

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-[#2E9BFF]/15 bg-[#050A14] shrink-0 sticky top-0 h-screen z-20">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#2E9BFF]/15">
          <Logo className="h-7 w-auto" />
          <span className="font-mono2 text-[10px] uppercase tracking-wider text-[#00F2FE] border border-[#00F2FE]/30 bg-[#00F2FE]/10 px-2 py-0.5 rounded-full">
            CMS Admin
          </span>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 pb-1 text-[10.5px] font-mono2 uppercase tracking-widest text-slate-500">
                {group.title}
              </div>
              {group.items.map((item) => {
                const active = isActive(item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-[#2E9BFF]/15 text-white border border-[#2E9BFF]/35 shadow-[0_0_15px_rgba(46,155,255,0.15)]"
                        : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <Icon size={17} className={active ? "text-[#00F2FE]" : "text-slate-400"} />
                    <span className="truncate">{item.label}</span>
                    {active && <ChevronRight size={14} className="ml-auto text-[#00F2FE] shrink-0" />}
                  </Link>
                );
              })}
            </div>
          ))}

          <div className="pt-2 border-t border-white/10">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-white/[0.04] transition-all"
            >
              <span className="flex items-center gap-3">
                <ExternalLink size={17} />
                <span>View Live Website</span>
              </span>
            </a>
          </div>
        </nav>

        {/* User Card & Logout in Sidebar Footer */}
        <div className="p-4 border-t border-[#2E9BFF]/15 bg-[#03070E]/80">
          <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white/[0.03] border border-white/10">
            <Link to="/admin/account" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#2E9BFF] to-[#00F2FE] flex items-center justify-center font-bold text-black text-xs shrink-0">
                {(adminUser?.username?.[0] || "A").toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">
                  {adminUser?.username || "Admin"}
                </div>
                <div className="text-[10px] font-mono2 text-slate-400 truncate flex items-center gap-1">
                  <Shield size={10} className="text-[#00F2FE]" />
                  <span>{adminUser?.role || "superadmin"}</span>
                </div>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              title="Log out"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-5 py-4 border-b border-[#2E9BFF]/15 bg-[#050A14] sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <Logo className="h-6 w-auto" />
            <span className="font-mono2 text-[9px] uppercase tracking-wider text-[#00F2FE] border border-[#00F2FE]/30 bg-[#00F2FE]/10 px-2 py-0.5 rounded-full">
              Admin
            </span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-300 hover:text-white"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </header>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#2E9BFF]/15 bg-[#050A14] px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2 text-[10px] font-mono2 uppercase tracking-widest text-slate-500">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium ${
                        active ? "bg-[#2E9BFF]/20 text-white" : "text-slate-300"
                      }`}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
            <div className="pt-2 border-t border-white/10 flex justify-between items-center">
              <span className="text-xs text-slate-400 font-mono2">{adminUser?.username}</span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs text-red-400 py-1 px-2 hover:bg-red-500/10 rounded"
              >
                <LogOut size={14} /> Log out
              </button>
            </div>
          </div>
        )}

        {/* Outlet for Admin Pages */}
        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
