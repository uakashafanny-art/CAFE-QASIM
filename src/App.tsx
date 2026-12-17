import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PrinterProvider } from './context/PrinterContext';
import { ToastProvider } from './context/ToastContext';
import HomePage from './pages/site/HomePage';
import CheckoutPage from './pages/site/CheckoutPage';
import OrderSuccessPage from './pages/site/OrderSuccessPage';
import TrackOrderPage from './pages/site/TrackOrderPage';
import NotFoundPage from './pages/site/NotFoundPage';

const LoginPage = lazy(() => import('./pages/admin/LoginPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const PosPage = lazy(() => import('./pages/admin/PosPage'));
const OrdersPage = lazy(() => import('./pages/admin/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/admin/OrderDetailPage'));
const MenuManagePage = lazy(() => import('./pages/admin/MenuManagePage'));
const BannersPage = lazy(() => import('./pages/admin/BannersPage'));
const DealsManagePage = lazy(() => import('./pages/admin/DealsManagePage'));
const ExpensesPage = lazy(() => import('./pages/admin/ExpensesPage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const ClosingPage = lazy(() => import('./pages/admin/ClosingPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));
const StaffPage = lazy(() => import('./pages/admin/StaffPage'));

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
    <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-6">
      <div className="text-sm font-bold text-[#a7d8cb]">Admin panel load ho raha hai...</div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <PrinterProvider>
              <BrowserRouter>
                <Suspense fallback={<AdminLoadingFallback />}>
                  <Routes>
                    {/* Public Customer Routes */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-success/:orderNo" element={<OrderSuccessPage />} />
                    <Route path="/track" element={<TrackOrderPage />} />

                    {/* Admin Auth */}
                    <Route path="/admin/login" element={<LoginPage />} />

                    {/* Staff (Owner + Cashier) Routes */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute allowedRoles={['owner', 'cashier']}>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/pos"
                      element={
                        <ProtectedRoute allowedRoles={['owner', 'cashier']}>
                          <PosPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/orders"
                      element={
                        <ProtectedRoute allowedRoles={['owner', 'cashier']}>
                          <OrdersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/orders/:id"
                      element={
                        <ProtectedRoute allowedRoles={['owner', 'cashier']}>
                          <OrderDetailPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/closing"
                      element={
                        <ProtectedRoute allowedRoles={['owner', 'cashier']}>
                          <ClosingPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Owner-Only Routes */}
                    <Route
                      path="/admin/menu"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <MenuManagePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/banners"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <BannersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/deals"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <DealsManagePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/expenses"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <ExpensesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/reports"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <ReportsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/settings"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <SettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/staff"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <StaffPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Fallback 404 */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </PrinterProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
