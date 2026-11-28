import { MessageCircle } from "lucide-react";
import { trackCroEvent } from "../lib/croTracker";

export default function WhatsAppFloat() {
  return (
    <a
      href="https://wa.me/923394092291"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Cortenex AI on WhatsApp"
      data-testid="whatsapp-floating-btn"
      onClick={() => trackCroEvent("whatsapp_click", "floating-whatsapp")}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex h-12 w-12 sm:h-auto sm:w-auto items-center justify-center gap-2 rounded-full border border-[#00F2FE]/40 bg-[#080E1A]/90 sm:px-4 sm:py-3 text-xs font-semibold text-white backdrop-blur-xl shadow-[0_8px_30px_rgba(0,242,254,0.22)] transition-all duration-300 hover:border-[#00F2FE] hover:bg-[#0B1528] hover:scale-105 active:scale-95"
    >
      <MessageCircle size={20} className="text-[#00F2FE] shrink-0" />
      <span className="hidden sm:inline font-mono2 uppercase tracking-wider text-[11px]">
        WhatsApp
      </span>
    </a>
  );
}

