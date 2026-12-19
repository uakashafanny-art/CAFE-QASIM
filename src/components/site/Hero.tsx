import { useEffect, useState } from 'react';
import { HERO_IMAGE } from '../../data/seedData';
import { formatRs } from '../../lib/format';
import {
  resolveHeroChips,
  resolveHeroImage,
  resolveHeroSubtitle,
} from '../../lib/heroConfig';
import type { Settings } from '../../types/db';

interface HeroProps {
  settings: Settings;
}

const ROTATING_WORDS = ['Garam', 'Taaza', 'Desi'];

export function Hero({ settings }: HeroProps) {
  const parts = settings.cafe_name.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';

  const resolvedSrc = resolveHeroImage(settings);
  const [imgFailed, setImgFailed] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const t = window.setInterval(() => {
      setWordIdx((i) => (i + 1) % ROTATING_WORDS.length);
    }, 2800);
    return () => window.clearInterval(t);
  }, []);

  const heroSrc = imgFailed ? HERO_IMAGE : resolvedSrc;
  const subtitle = resolveHeroSubtitle(settings);
  const chips = resolveHeroChips(settings);
  const minOrder = settings.min_order > 0 ? settings.min_order : 200;
  const isOpen = settings.online_orders_enabled;

  return (
    <section id="home" className="relative overflow-hidden text-center text-white">
      <div className="relative h-[360px] sm:h-[390px] w-full overflow-hidden">
        <img
          src={heroSrc}
          alt={`Garam Chicken Karahi — ${settings.cafe_name}`}
          width={1440}
          height={810}
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover animate-hero-zoom block"
        />

        <div
          aria-hidden="true"
          style={{ backgroundImage: 'var(--hero-shade)' }}
          className="absolute inset-0"
        />

        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 w-max max-w-[calc(100%-24px)]">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide shadow-md whitespace-nowrap ${
              isOpen
                ? 'bg-emerald-950/80 text-emerald-200 border border-emerald-400/40'
                : 'bg-red-950/85 text-red-200 border border-red-400/40'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {isOpen && (
                <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isOpen ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
            </span>
            <span>{isOpen ? 'OPEN NOW — Orders Chal Rahe Hain' : 'ABHI CLOSED — Call Karein'}</span>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-5 px-4 animate-fade-up">
          <p
            key={ROTATING_WORDS[wordIdx]}
            className="text-xs sm:text-sm font-black uppercase tracking-[2px] text-[#fed7aa] mb-1 animate-hero-word [text-shadow:0_2px_10px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]"
          >
            {ROTATING_WORDS[wordIdx]} Khana • Sadiqabad
          </p>
          <h1 className="font-display text-[36px] sm:text-[46px] font-black tracking-[1px] text-white [text-shadow:0_3px_14px_#000] leading-tight">
            {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
          </h1>
          <p className="text-[var(--hero-sub)] text-[13.5px] sm:text-[15px] mt-1 font-medium [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
            {subtitle}
          </p>

          <div className="flex flex-wrap gap-2 justify-center mt-3 animate-fade-up-delay text-[12px] sm:text-[13px] font-extrabold text-white">
            {chips.map((chip, idx) => (
              <span
                key={`${chip}-${idx}`}
                className="bg-[var(--accent-strong)]/95 px-[13px] py-[6px] rounded-full shadow-sm"
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-3 text-[11.5px] sm:text-[12.5px] font-bold text-white/95 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
            <span>Min Order: {formatRs(minOrder)}</span>
            <span>•</span>
            <span>
              Delivery: {settings.delivery_fee > 0 ? formatRs(settings.delivery_fee) : 'Rs 0 / Confirm on Call'}
            </span>
            <span>•</span>
            <span>Est. Time: 30–45 min (Sadiqabad)</span>
          </div>
        </div>
      </div>
    </section>
  );
}
