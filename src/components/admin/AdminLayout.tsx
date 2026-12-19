import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  ClipboardList,
  ExternalLink,
  Film,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Receipt,
  Settings as SettingsIcon,
  ShoppingBag,
  Tag,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useNewOrderSound } from '../../hooks/useNewOrderSound';
import { useRealtimeOrders } from '../../hooks/useRealtimeOrders';
import { ordersService } from '../../services/ordersService';
import { PrinterStatusButton } from '../pos/PrinterStatusButton';
import { ThemeToggleButton } from '../ui/ThemeToggleButton';
import { AdminErrorBoundary } from './AdminErrorBoundary';

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function AdminLayout({ title, children }: AdminLayoutProps) {
  const { user, isConfigured, signOut } = useAuth();
  const navigate = useNavigate();
  const { soundEnabled, toggleSound, playChime } = useNewOrderSound();
  const [moreOpen, setMoreOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleNewOnlineOrder = useCallback(() => {
    playChime();
  }, [playChime]);

  useRealtimeOrders({
    enabled: Boolean(user),
    onNewOnlineOrder: handleNewOnlineOrder,
  });

  const { data: newOrdersData } = useQuery({
    queryKey: ['orders', 'new-online-count'],
    queryFn: () => ordersService.list({ source: 'online', status: 'new', page: 1, pageSize: 1 }),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  const newOrdersCount = newOrdersData?.totalCount ?? 0;

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/pos', label: 'Counter POS', icon: Calculator, end: false },
    { to: '/admin/orders', label: 'Orders', icon: ClipboardList, end: false },
    { to: '/admin/customers', label: 'Customer History', icon: Users, end: false },
    { to: '/admin/menu', label: 'Menu', icon: ShoppingBag, end: false },
    { to: '/admin/banners', label: 'Banners', icon: Film, end: false },
    { to: '/admin/deals', label: 'Deals', icon: Tag, end: false },
    { to: '/admin/expenses', label: 'Expenses', icon: Receipt, end: false },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3, end: false },
    { to: '/admin/closing', label: 'Cash Closing', icon: Wallet, end: false },
    { to: '/admin/loyalty', label: 'Loyalty', icon: Gift, end: false },
    { to: '/admin/settings', label: 'Settings', icon: SettingsIcon, end: false },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row transition-colors">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[240px] lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--surface)] border-r border-[var(--border)] z-40">
        <div className="p-4 border-b border-[var(--border)]">
          <Link to="/admin" className="font-display text-xl font-black tracking-tight text-[var(--text)]">
            CAFE <span className="text-[var(--accent-light)]">QASIM</span>
          </Link>
          <div className="text-xs text-[var(--muted)] mt-1">
            {user?.full_name} · <span className="uppercase text-[var(--accent-strong)] font-bold">{user?.role}</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin sidebar navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-strong)] text-white shadow-sm'
                      : 'text-[var(--soft)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.to === '/admin/orders' && newOrdersCount > 0 && (
                  <span className="bg-white text-[var(--accent-dark)] text-xs font-black px-2 py-0.5 rounded-full tabular-nums">
                    {newOrdersCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border)] space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <ExternalLink className="w-4 h-4" />
            Customer Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold text-[var(--danger-text)] hover:bg-[var(--danger-soft)] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 lg:pl-[240px] flex flex-col min-h-screen pb-20 lg:pb-8 overflow-x-clip">
        {!isOnline && (
          <div className="bg-[var(--danger)] text-white text-xs font-bold px-4 py-2 flex items-center justify-center gap-2">
            <WifiOff className="w-4 h-4" />
            Internet nahi hai — connection check karein
          </div>
        )}

        {!isConfigured && (
          <div className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--soft)] text-xs px-4 py-1.5 flex items-center justify-between gap-2">
            <span>
              Supabase connect nahi hai — Demo Mode active hai (local browser storage par save ho raha hai).
            </span>
          </div>
        )}

        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[var(--topbar-bg)] backdrop-blur border-b border-[var(--border)] shadow-[var(--topbar-shadow)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-black text-[var(--text)] truncate">{title}</h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ThemeToggleButton />

              <Link
                to="/admin/orders?source=online&status=new"
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap ${
                  newOrdersCount > 0
                    ? 'bg-[var(--accent-strong)] text-white'
                    : 'bg-[var(--surface-2)] border border-[var(--border)] text-[var(--nav-text)] hover:opacity-90'
                }`}
              >
                <span>New Online</span>
                <span className="bg-white text-[var(--accent-dark)] px-1.5 py-0.2 rounded-full font-black tabular-nums">
                  {newOrdersCount}
                </span>
              </Link>

              <PrinterStatusButton />

              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Mute new order sound' : 'Enable new order sound'}
                title={soundEnabled ? 'Sound On' : 'Sound Off'}
                className="p-2 rounded-full bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent-strong)] text-[var(--soft)] cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[var(--success)]" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          <AdminErrorBoundary onLogout={handleLogout}>{children}</AdminErrorBoundary>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface)] border-t border-[var(--border)] grid grid-cols-5 h-16"
      >
        <NavLink
          to="/admin"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[11px] font-bold ${
              isActive ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          Dashboard
        </NavLink>
        <NavLink
          to="/admin/pos"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[11px] font-bold ${
              isActive ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <Calculator className="w-5 h-5 mb-0.5" />
          POS
        </NavLink>
        <NavLink
          to="/admin/orders"
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center text-[11px] font-bold ${
              isActive ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <ClipboardList className="w-5 h-5 mb-0.5" />
          Orders
          {newOrdersCount > 0 && (
            <span className="absolute top-1.5 right-3 bg-[var(--accent-strong)] text-white text-[10px] font-black px-1.5 rounded-full tabular-nums">
              {newOrdersCount}
            </span>
          )}
        </NavLink>
        <NavLink
          to="/admin/menu"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[11px] font-bold ${
              isActive ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <ShoppingBag className="w-5 h-5 mb-0.5" />
          Menu
        </NavLink>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center text-[11px] font-bold text-[var(--muted)] cursor-pointer"
        >
          <MenuIcon className="w-5 h-5 mb-0.5" />
          More
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[var(--overlay-bg)] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="w-full bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl p-5 animate-sheet-up">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="font-black text-[var(--text)]">{user?.full_name}</div>
                <div className="text-xs text-[var(--accent-strong)] uppercase font-bold">{user?.role}</div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-full bg-[var(--surface-2)] text-[var(--text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm px-4 py-3 rounded-xl"
                  >
                    <Icon className="w-4 h-4 text-[var(--accent-strong)]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <Link
                to="/"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] font-bold text-sm px-4 py-3 rounded-xl"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Customer Site</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] font-bold text-sm px-4 py-3 rounded-xl cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
