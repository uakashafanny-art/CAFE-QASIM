import { Suspense, lazy, useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AdminErrorBoundary } from './components/admin/AdminErrorBoundary';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PrinterProvider } from './context/PrinterContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import CartPage from './pages/site/CartPage';
import CheckoutPage from './pages/site/CheckoutPage';
import ContactPage from './pages/site/ContactPage';
import DealsPage from './pages/site/DealsPage';
import HomePage from './pages/site/HomePage';
import MenuPage from './pages/site/MenuPage';

const OrderSuccessPage = lazy(() => import('./pages/site/OrderSuccessPage'));
const TrackOrderPage = lazy(() => import('./pages/site/TrackOrderPage'));
const OrderHistoryPage = lazy(() => import('./pages/site/OrderHistoryPage'));
const RewardsPage = lazy(() => import('./pages/site/RewardsPage'));
const NotFoundPage = lazy(() => import('./pages/site/NotFoundPage'));

const LoginPage = lazy(() => import('./pages/admin/LoginPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const PosPage = lazy(() => import('./pages/admin/PosPage'));
const OrdersPage = lazy(() => import('./pages/admin/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/admin/OrderDetailPage'));
const CustomerHistoryPage = lazy(() => import('./pages/admin/CustomerHistoryPage'));
const MenuManagePage = lazy(() => import('./pages/admin/MenuManagePage'));
const BannersPage = lazy(() => import('./pages/admin/BannersPage'));
const DealsManagePage = lazy(() => import('./pages/admin/DealsManagePage'));
const ExpensesPage = lazy(() => import('./pages/admin/ExpensesPage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const ClosingPage = lazy(() => import('./pages/admin/ClosingPage'));
const LoyaltyPage = lazy(() => import('./pages/admin/LoyaltyPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function scrollToSectionById(targetId: string, behavior: ScrollBehavior = 'smooth'): boolean {
  const el = document.getElementById(targetId);
  if (!el) return false;
  const stickyEl = document.querySelector<HTMLElement>('.sticky');
  const stickyHeight = stickyEl ? stickyEl.getBoundingClientRect().height : 136;
  const top = Math.max(
    0,
    Math.round(el.getBoundingClientRect().top + window.scrollY - stickyHeight - 12)
  );
  window.scrollTo({ top, behavior });
  return true;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    const pathChanged = prevPathRef.current !== null && prevPathRef.current !== pathname;
    prevPathRef.current = pathname;

    if (pathname === '/' && hash) {
      const normalizedHash = hash.replace(/^#/, '').toLowerCase();
      if (normalizedHash === 'menu' || normalizedHash.startsWith('menu-')) {
        navigate('/menu', { replace: true });
        return;
      }
      if (normalizedHash === 'deals') {
        navigate('/deals', { replace: true });
        return;
      }
      if (normalizedHash === 'contact') {
        navigate('/contact', { replace: true });
        return;
      }
    }

    if (hash) {
      if (pathChanged) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
      const targetId = hash.replace(/^#/, '');
      let attempts = 0;
      let timerId: number | null = null;

      const tryScroll = () => {
        if (scrollToSectionById(targetId, 'smooth')) return;
        attempts += 1;
        if (attempts < 20) {
          timerId = window.setTimeout(tryScroll, 40);
        }
      };

      const rafId = window.requestAnimationFrame(tryScroll);
      return () => {
        window.cancelAnimationFrame(rafId);
        if (timerId !== null) window.clearTimeout(timerId);
      };
    }

    if (pathChanged) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname, hash, navigate]);

  return null;
}

function ShareRouteRedirect({ type }: { type: 'item' | 'deal' }) {
  const { id } = useParams<{ id: string }>();
  const numericId = Number(id);
  const to =
    Number.isInteger(numericId) && numericId > 0
      ? `/?${type}=${numericId}`
      : type === 'deal'
        ? '/deals'
        : '/menu';
  return <Navigate to={to} replace />;
}

function AdminLoadingFallback() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center gap-3 p-6">
      <Loader2 className="w-7 h-7 text-[var(--accent-strong)] animate-spin" />
      <div className="text-sm font-bold text-[var(--muted)]">Load ho raha hai...</div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <PrinterProvider>
                <BrowserRouter>
                  <ScrollManager />
                  <AdminErrorBoundary>
                    <Suspense fallback={<AdminLoadingFallback />}>
                    <Routes>
                    {/* Public Customer Routes */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/menu" element={<MenuPage />} />
                    <Route path="/menu/:categorySlug" element={<MenuPage />} />
                    <Route path="/deals" element={<DealsPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-success/:orderNo" element={<OrderSuccessPage />} />
                    <Route path="/track" element={<TrackOrderPage />} />
                    <Route path="/orders" element={<OrderHistoryPage />} />
                    <Route path="/order-history" element={<OrderHistoryPage />} />
                    <Route path="/rewards" element={<RewardsPage />} />
                    <Route path="/share/item/:id" element={<ShareRouteRedirect type="item" />} />
                    <Route path="/share/deal/:id" element={<ShareRouteRedirect type="deal" />} />

                    {/* Admin Auth */}
                    <Route path="/admin/login" element={<LoginPage />} />

                    {/* Owner Admin & POS Routes */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/pos"
                      element={
                        <ProtectedRoute>
                          <PosPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/orders"
                      element={
                        <ProtectedRoute>
                          <OrdersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/orders/:id"
                      element={
                        <ProtectedRoute>
                          <OrderDetailPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/customers"
                      element={
                        <ProtectedRoute>
                          <CustomerHistoryPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/menu"
                      element={
                        <ProtectedRoute>
                          <MenuManagePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/banners"
                      element={
                        <ProtectedRoute>
                          <BannersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/deals"
                      element={
                        <ProtectedRoute>
                          <DealsManagePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/expenses"
                      element={
                        <ProtectedRoute>
                          <ExpensesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/reports"
                      element={
                        <ProtectedRoute>
                          <ReportsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/closing"
                      element={
                        <ProtectedRoute>
                          <ClosingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/loyalty"
                      element={
                        <ProtectedRoute>
                          <LoyaltyPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/settings"
                      element={
                        <ProtectedRoute>
                          <SettingsPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Fallback 404 */}
                    <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </AdminErrorBoundary>
              </BrowserRouter>
            </PrinterProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  </QueryClientProvider>
  );
}
