import { MARQUEE_ITEMS } from "../data/content";

export default function Marquee() {
  const row = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div
      className="relative overflow-hidden border-y border-[#2E9BFF]/15 bg-[#050A14] py-7 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
      data-testid="marquee"
    >
      <p className="sr-only">{MARQUEE_ITEMS.join(", ")}</p>
      <div
        aria-hidden="true"
        className="marquee-track flex w-max items-center gap-14 whitespace-nowrap hover:[animation-play-state:paused]"
      >
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-14">
            <span className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#6D84B8] transition-colors duration-300 hover:text-white">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#00F2FE]/50 shadow-[0_0_8px_rgba(0,242,254,0.6)]" />
          </span>
        ))}
      </div>
    </div>
  );
}
