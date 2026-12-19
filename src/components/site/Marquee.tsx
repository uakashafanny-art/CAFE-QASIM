import { resolveMarqueeText } from '../../lib/heroConfig';
import type { Settings } from '../../types/db';

interface MarqueeProps {
  settings?: Partial<Settings> | null;
}

export function Marquee({ settings }: MarqueeProps) {
  const stripText = resolveMarqueeText(settings);
  return (
    <div className="bg-[var(--accent-strong)] text-white overflow-hidden whitespace-nowrap py-[9px] font-extrabold text-sm">
      <div className="animate-marquee">
        <span>{stripText}</span>
        <span>{stripText}</span>
      </div>
    </div>
  );
}
