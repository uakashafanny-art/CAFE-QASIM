import { Link } from 'react-router-dom';
import type { Settings } from '../../types/db';

interface SiteFooterProps {
  settings: Settings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  return (
    <footer className="border-t border-[var(--border)] text-center text-[var(--footer)] text-[12.5px] py-4 px-4 max-w-[1280px] mx-auto leading-[1.6] mt-6">
      <p className="font-semibold text-[var(--muted)]">
        {settings.cafe_name} — {settings.address}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mt-1.5">
        <Link
          to="/menu"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Menu
        </Link>
        <Link
          to="/deals"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Deals
        </Link>
        <Link
          to="/cart"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Cart
        </Link>
        <Link
          to="/contact"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Contact
        </Link>
        <Link
          to="/rewards"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Loyalty Rewards
        </Link>
        <Link
          to="/track"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Track Order
        </Link>
        <Link
          to="/orders"
          className="min-h-[40px] inline-flex items-center px-2.5 hover:text-[var(--accent-strong)] underline underline-offset-4 whitespace-nowrap"
        >
          Order History
        </Link>
      </div>
    </footer>
  );
}
