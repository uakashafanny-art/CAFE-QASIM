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
    <section id="home" className="relative overflow-hidden text-center text-white">
      <div className="relative h-[340px] w-full overflow-hidden">
        {settings.hero_video_url ? (
          <video key={settings.hero_video_url} src={settings.hero_video_url} poster={settings.hero_image_url || HERO_IMAGE} autoPlay muted loop playsInline preload="metadata" className="w-full h-full object-cover block" aria-label="Cafe Qasim homepage video" />
        ) : (
          <img src={settings.hero_image_url || HERO_IMAGE} alt="Garam Chicken Karahi — Cafe Qasim" referrerPolicy="no-referrer" className="w-full h-full object-cover animate-hero-zoom block" />
        )}

        {/* Subtle CSS steam wisps over hot karahi */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[24%] left-1/2 -translate-x-1/2 flex gap-5"
        >
          <span className="w-6 h-14 rounded-full bg-white/25 blur-md animate-steam" />
          <span
            className="w-8 h-16 rounded-full bg-white/20 blur-lg animate-steam"
            style={{ animationDelay: '0.8s' }}
          />
        </div>

        <div
          aria-hidden="true"
          style={{ backgroundImage: 'var(--hero-shade)' }}
          className="absolute inset-0"
        />

        <div className="absolute inset-x-0 bottom-4 px-4 animate-fade-up">
          <h1 className="font-display text-[38px] sm:text-[42px] font-black tracking-[1px] text-white [text-shadow:0_3px_14px_#000] leading-tight">
            {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
          </h1>
          <p className="text-[var(--hero-sub)] text-[14px] sm:text-[15px] mt-1 font-medium [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
            {settings.address} • {settings.timings_text}
          </p>
          <div className="flex flex-wrap gap-2 justify-center mt-3 animate-fade-up-delay text-[13px] font-extrabold text-white">
            {[settings.hero_badge_1 || 'Chicken Karahi Half — Rs 900', settings.hero_badge_2 || 'BBQ Platter — Rs 2,499', settings.hero_badge_3 || 'Kashmiri Chai — Rs 200'].filter((badge) => badge.trim()).map((badge, index) => (
              <span key={index} className="bg-[var(--accent-strong)]/95 px-[13px] py-[7px] rounded-full shadow-sm">{badge}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
