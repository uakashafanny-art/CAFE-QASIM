import { Bluetooth, BluetoothConnected, Printer } from 'lucide-react';
import { usePrinter } from '../../context/PrinterContext';

export function PrinterStatusButton() {
  const { connected, connecting, deviceName, bleSupported, isIos, connect, disconnect } = usePrinter();

  if (!bleSupported) {
    return (
      <span
        title={
          isIos
            ? 'iPhone/iPad par Bluetooth print support nahi karta — Browser Print fallback chalega'
            : 'Browser Print fallback active'
        }
        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--warning-text)] bg-[var(--warning-soft)] border border-[var(--warning-border)] px-3.5 py-2 rounded-full whitespace-nowrap"
      >
        <Printer className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isIos ? 'iOS: Browser Print' : 'Browser Print'}</span>
      </span>
    );
  }

  if (connected) {
    return (
      <button
        type="button"
        onClick={disconnect}
        title="Bluetooth printer disconnect karein"
        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--success-text)] bg-[var(--success-soft)] border border-[var(--success-border)] hover:opacity-85 px-3.5 py-2 rounded-full cursor-pointer whitespace-nowrap"
      >
        <BluetoothConnected className="w-3.5 h-3.5" />
        <span className="hidden sm:inline max-w-[120px] truncate">{deviceName || 'Printer Ready'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={connect}
      disabled={connecting}
      className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)] bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] px-3.5 py-2 rounded-full cursor-pointer whitespace-nowrap disabled:opacity-50"
    >
      <Bluetooth className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
      <span>{connecting ? 'Connecting...' : 'Printer Connect'}</span>
    </button>
  );
}
