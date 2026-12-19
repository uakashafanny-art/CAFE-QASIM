import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Bluetooth, BluetoothConnected, Eye, EyeOff, Film, Lock, Printer, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { HeroBannerCard } from '../../components/admin/HeroBannerCard';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { ErrorState } from '../../components/ui/Primitives';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { getPktToday } from '../../lib/format';
import { getReadySupabase } from '../../lib/supabaseClient';
import { settingsService } from '../../services/settingsService';
import type { Order } from '../../types/db';

export default function SettingsPage() {
  const { data: settings, isLoading, error, refetch } = useSettings();
  const { showToast } = useToast();
  const {
    connected: printerConnected,
    connecting: printerConnecting,
    deviceName: printerName,
    bleSupported,
    isIos,
    connect: connectPrinter,
    disconnect: disconnectPrinter,
    printTestReceipt,
  } = usePrinter();
  const queryClient = useQueryClient();
  const [testingPrint, setTestingPrint] = useState(false);
  const [testReceiptOrder, setTestReceiptOrder] = useState<Order | null>(null);

  const [cafeName, setCafeName] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [waiterWhatsappPhone, setWaiterWhatsappPhone] = useState('');
  const [address, setAddress] = useState('');
  const [timingsText, setTimingsText] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [minOrder, setMinOrder] = useState('0');
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [paperWidth, setPaperWidth] = useState<58 | 80>(80);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordDone, setPasswordDone] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordDone('');

    if (newPassword.length < 8) {
      setPasswordError('Naya password kam az kam 8 huroof ka hona chahiye.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Dono passwords match nahi kar rahe.');
      return;
    }

    setPasswordSaving(true);
    try {
      const client = await getReadySupabase();
      if (!client) {
        setPasswordError('Live Supabase auth connect nahi hai. Live site par login kar ke password badlein.');
        return;
      }
      const { error: authError } = await client.auth.updateUser({ password: newPassword });
      if (authError) {
        setPasswordError(authError.message || 'Password update nahi ho saka.');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setPasswordDone('Password kamyabi se update ho gaya.');
      showToast('Password update ho gaya', 'success');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Password update fail ho gaya.');
    } finally {
      setPasswordSaving(false);
    }
  };

  useEffect(() => {
    if (!settings) return;
    setCafeName(settings.cafe_name);
    setPhone1(settings.phone_1);
    setPhone2(settings.phone_2);
    setWaiterWhatsappPhone(settings.waiter_whatsapp_phone ?? '');
    setAddress(settings.address);
    setTimingsText(settings.timings_text);
    setReceiptFooter(settings.receipt_footer);
    setDeliveryFee(String(settings.delivery_fee));
    setMinOrder(String(settings.min_order));
    setOnlineEnabled(settings.online_orders_enabled);
    setPaperWidth(settings.paper_width_mm);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      settingsService.update({
        cafe_name: cafeName.trim() || 'Cafe Qasim',
        phone_1: phone1.trim(),
        phone_2: phone2.trim(),
        waiter_whatsapp_phone: waiterWhatsappPhone.trim(),
        address: address.trim(),
        timings_text: timingsText.trim(),
        receipt_footer: receiptFooter.trim(),
        delivery_fee: Math.max(0, Math.round(Number(deliveryFee) || 0)),
        min_order: Math.max(0, Math.round(Number(minOrder) || 0)),
        online_orders_enabled: onlineEnabled,
        paper_width_mm: paperWidth,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      showToast('Settings save ho gayin', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  return (
    <AdminLayout title="Cafe Settings">
      {isLoading ? (
        <div className="h-64 bg-[var(--skeleton-bg)] border border-[var(--border)] rounded-2xl animate-pulse" />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Settings load nahi ho sakin'}
          onRetry={() => refetch()}
        />
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="max-w-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-4 bg-[var(--citem-bg)] border border-[var(--border)] rounded-xl p-4">
              <div>
                <div className="font-black text-[var(--text)] text-sm">Website Par Online Orders</div>
                <div className="text-xs text-[var(--muted)]">
                  Band karne par customer checkout nahi kar sakenge
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlineEnabled}
                  onChange={(e) => setOnlineEnabled(e.target.checked)}
                  className="accent-[var(--success)] w-5 h-5"
                />
                <span className={`text-xs font-black ${onlineEnabled ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                  {onlineEnabled ? 'ON' : 'OFF'}
                </span>
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Cafe Name</label>
                <input
                  type="text"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Timings Text</label>
                <input
                  type="text"
                  value={timingsText}
                  onChange={(e) => setTimingsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Phone 1</label>
                <input
                  type="text"
                  value={phone1}
                  onChange={(e) => setPhone1(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Phone 2</label>
                <input
                  type="text"
                  value={phone2}
                  onChange={(e) => setPhone2(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="waiter-wa-phone" className="block text-xs font-bold text-[var(--soft)] mb-1">
                Waiter WhatsApp Number
              </label>
              <input
                id="waiter-wa-phone"
                type="tel"
                value={waiterWhatsappPhone}
                onChange={(e) => setWaiterWhatsappPhone(e.target.value)}
                placeholder="Maslan: 03001234567"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)] tabular-nums"
              />
              <p className="text-[11px] text-[var(--muted)] mt-1">
                Khali hone par Cafe Phone 1 use hoga
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Delivery Fee (Rs)</label>
                <input
                  type="number"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm tabular-nums outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Minimum Order (Rs)</label>
                <input
                  type="number"
                  min="0"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm tabular-nums outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Receipt Paper Width</label>
                <select
                  value={paperWidth}
                  onChange={(e) => setPaperWidth(Number(e.target.value) as 58 | 80)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none focus:border-[var(--accent)]"
                >
                  <option value={80}>80mm (48 chars)</option>
                  <option value={58}>58mm (32 chars)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Receipt Footer Message</label>
              <input
                type="text"
                value={receiptFooter}
                onChange={(e) => setReceiptFooter(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-sm px-6 py-3 rounded-full cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saveMutation.isPending ? 'Saving...' : 'Settings Save Karein'}</span>
            </button>
          </form>

          {/* Thermal Printer Setup Card */}
          <div className="max-w-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] text-[var(--accent-strong)] flex items-center justify-center shrink-0">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-[var(--text)]">
                    Thermal Printer Setup ({paperWidth}mm)
                  </h2>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Bluetooth ESC/POS printer connect karein ya USB / Wi-Fi / System Print se bill print karein.
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-black px-3 py-1 rounded-full border whitespace-nowrap ${
                  printerConnected
                    ? 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]'
                    : 'bg-[var(--warning-soft)] text-[var(--warning-text)] border-[var(--warning-border)]'
                }`}
              >
                {printerConnected ? `Connected: ${printerName || 'BLE'}` : 'System Print Mode'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {bleSupported ? (
                printerConnected ? (
                  <button
                    type="button"
                    onClick={disconnectPrinter}
                    className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full cursor-pointer hover:opacity-90"
                  >
                    <BluetoothConnected className="w-4 h-4 text-[var(--success)]" />
                    <span>Disconnect Printer</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={printerConnecting}
                    onClick={() => void connectPrinter()}
                    className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-full cursor-pointer"
                  >
                    <Bluetooth className="w-4 h-4" />
                    <span>{printerConnecting ? 'Connecting...' : 'Bluetooth Printer Connect Karein'}</span>
                  </button>
                )
              ) : (
                <span className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)] font-bold text-xs px-4 py-2.5 rounded-full">
                  {isIos ? 'iOS Safari: System Print use karein' : 'Chrome Desktop/Android par BLE available hai'}
                </span>
              )}

              <button
                type="button"
                disabled={testingPrint}
                onClick={async () => {
                  setTestingPrint(true);
                  try {
                    const effectiveSettings = {
                      ...(settings ?? SEED_SETTINGS),
                      paper_width_mm: paperWidth,
                      cafe_name: cafeName.trim() || settings?.cafe_name || 'Cafe Qasim',
                      address: address.trim() || settings?.address || '',
                      phone_1: phone1.trim() || settings?.phone_1 || '',
                    };
                    const res = await printTestReceipt(effectiveSettings);
                    if (res.method === 'fallback') {
                      const nowIso = new Date().toISOString();
                      setTestReceiptOrder({
                        id: 'test-print-sample',
                        order_no: 9999,
                        source: 'counter',
                        status: 'completed',
                        payment_method: 'cash',
                        payment_status: 'paid',
                        customer_name: null,
                        customer_phone: null,
                        customer_address: null,
                        note: '[TEST] Printer Sample Receipt',
                        subtotal: 910,
                        discount: 0,
                        delivery_fee: 0,
                        total: 910,
                        amount_received: null,
                        change_given: null,
                        cancel_reason: null,
                        cancelled_by: null,
                        cancelled_at: null,
                        created_by: null,
                        updated_by: null,
                        business_date: getPktToday(),
                        created_at: nowIso,
                        updated_at: nowIso,
                        is_test: true,
                        items: [
                          {
                            id: 1,
                            order_id: 'test-print-sample',
                            item_type: 'item',
                            menu_item_id: null,
                            deal_id: null,
                            name_snapshot: 'Chicken Karahi Half',
                            rate_snapshot: 750,
                            quantity: 1,
                            line_total: 750,
                          },
                          {
                            id: 2,
                            order_id: 'test-print-sample',
                            item_type: 'item',
                            menu_item_id: null,
                            deal_id: null,
                            name_snapshot: 'Special Chai',
                            rate_snapshot: 80,
                            quantity: 2,
                            line_total: 160,
                          },
                        ],
                      });
                      showToast('Bluetooth connect nahi — sample receipt preview khol di gayi hai.', 'info');
                    }
                  } finally {
                    setTestingPrint(false);
                  }
                }}
                className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full cursor-pointer hover:opacity-90 disabled:opacity-50"
              >
                <Printer className="w-4 h-4 text-[var(--accent-strong)]" />
                <span>{testingPrint ? 'Printing...' : 'Test Print (Sample Bill)'}</span>
              </button>
            </div>

            <div className="bg-[var(--citem-bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--soft)] space-y-1">
              <div className="font-bold text-[var(--text)]">Setup Guide:</div>
              <div>1. Bluetooth printer on karein aur phone/PC ke Chrome browser se connect karein (58mm ya 80mm upar select karein).</div>
              <div>2. USB/LAN thermal printer ya iPhone/iPad ke liye direct Browser / System Print (AirPrint / RawBT) kaam karega.</div>
            </div>
          </div>

          {/* Hero Banner Image, Message & Marquee Editor */}
          <HeroBannerCard settings={settings ?? SEED_SETTINGS} />

          {/* Shortcut to Category Videos & Real Photos */}
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#f97316]/15 text-[var(--accent-strong)] flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-[var(--text)]">
                  Category Videos &amp; Real Photos (Nashta, Salan, Karahi, BBQ…)
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Har category ke liye apni video (.mp4/.webm), real photo ya poster photo upload aur preview karein.
                </p>
              </div>
            </div>
            <Link
              to="/admin/banners"
              className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-full shrink-0"
            >
              <span>Banners Manage Karein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Security: Change Owner Password */}
          <form
            onSubmit={handlePasswordChange}
            className="max-w-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] text-[var(--accent-strong)] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-[var(--text)]">
                  Security — Password Tabdeel Karein
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Kam az kam 8 huroof ka mazboot password rakhein. Password kahin log ya store nahi kiya jata.
                </p>
              </div>
            </div>

            {passwordError && (
              <div className="rounded-xl bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] text-xs font-bold px-3.5 py-2.5">
                {passwordError}
              </div>
            )}
            {passwordDone && (
              <div className="rounded-xl bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] text-xs font-bold px-3.5 py-2.5">
                {passwordDone}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="new-owner-password" className="block text-xs font-bold text-[var(--soft)] mb-1">
                  Naya Password
                </label>
                <div className="relative">
                  <input
                    id="new-owner-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kam az kam 8 huroof"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    aria-label={showPasswords ? 'Password chhupayein' : 'Password dikhayein'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="confirm-owner-password" className="block text-xs font-bold text-[var(--soft)] mb-1">
                  Dobara Likhein
                </label>
                <input
                  id="confirm-owner-password"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Naya password dobara"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={passwordSaving}
              className="inline-flex items-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] text-[var(--text)] disabled:opacity-50 font-black text-xs sm:text-sm px-5 py-2.5 rounded-full cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[var(--accent-strong)]" />
              <span>{passwordSaving ? 'Updating...' : 'Password Update Karein'}</span>
            </button>
          </form>
        </div>
      )}

      <ReceiptModal
        order={testReceiptOrder}
        settings={{
          ...(settings ?? SEED_SETTINGS),
          paper_width_mm: paperWidth,
          cafe_name: cafeName.trim() || settings?.cafe_name || 'Cafe Qasim',
          address: address.trim() || settings?.address || '',
          phone_1: phone1.trim() || settings?.phone_1 || '',
        }}
        title="Printer Test Receipt"
        onClose={() => setTestReceiptOrder(null)}
      />
    </AdminLayout>
  );
}
