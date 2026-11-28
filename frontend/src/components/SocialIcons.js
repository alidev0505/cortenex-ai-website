import React from "react";
import { SOCIAL_LINKS } from "../data/content";

export function SocialIcon({ id, size = 18, className = "" }) {
  switch (id) {
    case "github":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
      );
    case "linkedin":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case "instagram":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "threads":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M12.186 24h-.007c-3.581-.024-6.334-1.213-8.184-3.535C2.274 18.243 1.5 15.228 1.5 11.5 1.5 4.886 6.304 0 12.186 0c3.167 0 5.922 1.34 7.756 3.773 1.758 2.33 2.558 5.485 2.558 8.727 0 .553-.447 1-1 1s-1-.447-1-1c0-2.898-.716-5.698-2.228-7.703C16.828 2.83 14.595 2 12.186 2 7.382 2 3.5 6.136 3.5 11.5c0 3.332.68 5.952 2.022 7.788 1.487 2.035 3.78 3.102 6.649 3.124 2.844-.022 5.14-1.089 6.649-3.124 1.026-1.385 1.636-3.267 1.87-5.588h-4.327c-2.316 0-4.195-1.879-4.195-4.195s1.879-4.195 4.195-4.195c2.315 0 4.195 1.879 4.195 4.195 0 .428-.063.842-.187 1.232 1.042-.423 1.787-1.442 1.787-2.632 0-3.137-2.363-5.695-5.5-5.695-3.033 0-5.5 2.467-5.5 5.5s2.467 5.5 5.5 5.5h4.11c-.347 2.946-1.328 5.372-2.833 7.027-1.748 1.921-4.29 2.868-7.349 2.868z" />
        </svg>
      );
    case "pinterest":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
        </svg>
      );
    default:
      return null;
  }
}

export function SocialIconRow({ size = 18, className = "" }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} role="list" aria-label="Social media channels">
      {SOCIAL_LINKS.map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Follow Cortenex AI on ${item.name}`}
          className="group flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition-all duration-300 hover:border-[#00F2FE]/50 hover:bg-[#00F2FE]/10 hover:text-[#00F2FE] hover:shadow-[0_0_15px_rgba(0,242,254,0.3)] active:scale-95"
        >
          <SocialIcon id={item.id} size={size} className="transition-transform duration-300 group-hover:scale-110" />
        </a>
      ))}
    </div>
  );
}

