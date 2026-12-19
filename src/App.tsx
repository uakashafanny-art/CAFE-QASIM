import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminErrorBoundary } from './components/admin/AdminErrorBoundary';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PrinterProvider } from './context/PrinterContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import HomePage from './pages/site/HomePage';

const CheckoutPage = lazy(() => import('./pages/site/CheckoutPage'));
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
                  <AdminErrorBoundary>
                    <Suspense fallback={<AdminLoadingFallback />}>
                    <Routes>
                    {/* Public Customer Routes */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-success/:orderNo" element={<OrderSuccessPage />} />
                    <Route path="/track" element={<TrackOrderPage />} />
                    <Route path="/orders" element={<OrderHistoryPage />} />
                    <Route path="/order-history" element={<OrderHistoryPage />} />
                    <Route path="/rewards" element={<RewardsPage />} />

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
