import { useEffect, useState } from 'react';
import { HERO_IMAGE } from '../../data/seedData';
import { formatRs } from '../../lib/format';
import { getOrderRules } from '../../lib/orderRules';
import { prefersReducedMotion } from '../../lib/motion';
import {
  resolveHeroChips,
  resolveHeroImage,
  resolveHeroSubtitle,
} from '../../lib/heroConfig';
import type { Settings } from '../../types/db';

interface HeroProps {
  settings: Settings;
  onSelectChip?: (chipText: string) => void;
}

const ROTATING_WORDS = ['Garam', 'Taaza', 'Desi'];
const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function useHeadlineDecode(targetText: string): string {
  const [display, setDisplay] = useState(targetText);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(targetText);
      return;
    }

    const upper = targetText.toUpperCase();
    const totalFrames = 12;
    let frame = 0;

    const timer = window.setInterval(() => {
      frame += 1;
      const revealedCount = Math.floor((frame / totalFrames) * upper.length);
      const next = upper
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < revealedCount || frame >= totalFrames) return ch;
          return SCRAMBLE_GLYPHS[(idx * 7 + frame * 3) % SCRAMBLE_GLYPHS.length];
        })
        .join('');
      setDisplay(next);
      if (frame >= totalFrames) {
        window.clearInterval(timer);
      }
    }, 34);

    return () => window.clearInterval(timer);
  }, [targetText]);

  return display;
}

export function Hero({ settings, onSelectChip }: HeroProps) {
  const parts = settings.cafe_name.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';
  const fullHeadline = `${firstWord.toUpperCase()} ${restWords.toUpperCase()}`;
  const decodedHeadline = useHeadlineDecode(fullHeadline);
  const decodedParts = decodedHeadline.split(' ');
  const decodedFirst = decodedParts[0] ?? firstWord.toUpperCase();
  const decodedRest = decodedParts.slice(1).join(' ') || restWords.toUpperCase();

  const resolvedSrc = resolveHeroImage(settings);
  const [imgFailed, setImgFailed] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = window.setInterval(() => {
      setWordIdx((i) => (i + 1) % ROTATING_WORDS.length);
    }, 2800);
    return () => window.clearInterval(t);
  }, []);

  const heroSrc = imgFailed ? HERO_IMAGE : resolvedSrc;
  const subtitle = resolveHeroSubtitle(settings);
  const chips = resolveHeroChips(settings);
  const rules = getOrderRules(settings);
  const isOpen = settings.online_orders_enabled;

  return (
    <section id="home" className="relative overflow-hidden text-center text-white">
      <div className="relative h-[230px] sm:h-[260px] w-full overflow-hidden">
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

        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-max max-w-[calc(100%-24px)]">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide shadow-md whitespace-nowrap ${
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

        <div className="absolute inset-x-0 bottom-3.5 sm:bottom-4 px-3 sm:px-4 animate-fade-up">
          <p
            key={ROTATING_WORDS[wordIdx]}
            className="text-[11px] sm:text-xs font-black uppercase tracking-[2px] text-[#fed7aa] mb-0.5 animate-hero-word [text-shadow:0_2px_10px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]"
          >
            {ROTATING_WORDS[wordIdx]} Khana • Sadiqabad
          </p>
          <h1
            aria-label={fullHeadline}
            className="font-display text-[30px] sm:text-[42px] font-black tracking-[1px] text-white [text-shadow:0_3px_14px_#000] leading-tight"
          >
            <span aria-hidden="true">
              {decodedFirst} <span className="text-[#fb923c]">{decodedRest}</span>
            </span>
          </h1>
          <p className="text-[var(--hero-sub)] text-[12.5px] sm:text-[14.5px] mt-0.5 font-medium [text-shadow:0_2px_8px_rgba(0,0,0,0.9)] line-clamp-1">
            {subtitle}
          </p>

          <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center mt-2 animate-fade-up-delay text-[11px] sm:text-[12.5px] font-extrabold text-white">
            {chips.map((chip, idx) =>
              onSelectChip ? (
                <button
                  key={`${chip}-${idx}`}
                  type="button"
                  onClick={() => onSelectChip(chip)}
                  className="cq-btn-squash bg-[var(--accent-strong)]/95 hover:bg-[var(--accent)] px-3 py-1 rounded-full shadow-sm cursor-pointer transition-colors whitespace-nowrap"
                >
                  {chip}
                </button>
              ) : (
                <span
                  key={`${chip}-${idx}`}
                  className="bg-[var(--accent-strong)]/95 px-3 py-1 rounded-full shadow-sm whitespace-nowrap"
                >
                  {chip}
                </span>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 mt-2 text-[11px] sm:text-[12px] font-bold text-white/95 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
            <span>Min Order: {formatRs(rules.minOrder)}</span>
            <span aria-hidden="true">•</span>
            <span>Delivery: {rules.deliveryFeeLabel}</span>
            <span aria-hidden="true">•</span>
            <span>{rules.deliveryTimeLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
