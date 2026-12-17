import { HERO_IMAGE } from '../../data/seedData';
import type { Settings } from '../../types/db';

interface HeroProps {
  settings: Settings;
}

export function Hero({ settings }: HeroProps) {
  const parts = settings.cafe_name.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';

  return (
    <section id="home" className="relative overflow-hidden text-center">
      <div className="relative h-[365px] sm:h-[400px] w-full overflow-hidden">
        <img
          src={HERO_IMAGE}
          alt="Garam Chicken Karahi — Cafe Qasim"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover animate-hero-zoom block"
        />

        {/* Subtle CSS steam wisps over hot karahi (no emojis) */}
        <div aria-hidden="true" className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 flex gap-6">
          <span className="w-6 h-14 rounded-full bg-white/25 blur-md animate-steam" />
          <span
            className="w-8 h-16 rounded-full bg-white/20 blur-lg animate-steam"
            style={{ animationDelay: '0.9s' }}
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#06231f]/25 via-[#06231f]/65 to-[#06231f]"
        />

        <div className="absolute inset-x-0 bottom-4 sm:bottom-6 px-3 sm:px-4 animate-fade-up">
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-wide text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)]">
            {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
          </h1>
          <p className="text-[#d7f0e8] text-xs sm:text-base mt-1.5 font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            {settings.address} • {settings.timings_text}
          </p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center mt-3 animate-fade-up-delay text-[11px] sm:text-[13px] font-bold text-white">
            <span className="bg-[#f97316] shadow-sm px-2.5 sm:px-3 py-1 rounded-full">
              Chicken Karahi Half — Rs 900
            </span>
            <span className="bg-[#f97316] shadow-sm px-2.5 sm:px-3 py-1 rounded-full">
              BBQ Platter — Rs 2,499
            </span>
            <span className="bg-[#f97316] shadow-sm px-2.5 sm:px-3 py-1 rounded-full">
              Kashmiri Chai — Rs 200
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
