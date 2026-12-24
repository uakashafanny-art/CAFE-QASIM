import { Home, MapPin, ShoppingCart, Tag, UtensilsCrossed } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { OdometerNumber } from '../ui/OdometerNumber';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { totalCount } = useCart();

  const items = [
    {
      to: '/',
      label: 'Home',
      icon: Home,
      active: pathname === '/',
    },
    {
      to: '/menu',
      label: 'Menu',
      icon: UtensilsCrossed,
      active: pathname === '/menu' || pathname.startsWith('/menu/'),
    },
    {
      to: '/deals',
      label: 'Deals',
      icon: Tag,
      active: pathname === '/deals',
    },
    {
      to: '/cart',
      label: 'Cart',
      icon: ShoppingCart,
      active: pathname === '/cart' || pathname === '/checkout',
      badge: totalCount,
    },
    {
      to: '/contact',
      label: 'Contact',
      icon: MapPin,
      active: pathname === '/contact',
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-bottom-nav"
      className="sm:hidden fixed inset-x-0 bottom-0 z-[55] bg-[var(--topbar-bg)]/95 backdrop-blur-md border-t border-[var(--border)] shadow-[0_-4px_18px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)] transition-colors"
    >
      <div className="grid grid-cols-5 h-[58px]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={item.active ? 'page' : undefined}
              className={`cq-btn-squash relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                item.active
                  ? 'text-[var(--accent-strong)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--accent-strong)] text-white text-[10px] font-black inline-flex items-center justify-center tabular-nums leading-none">
                    <OdometerNumber value={item.badge} />
                  </span>
                )}
              </span>
              <span className="leading-none">{item.label}</span>
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[var(--accent-strong)]"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
