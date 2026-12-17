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
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fde047] bg-[#eab308]/15 border border-[#eab308]/40 px-3 py-1.5 rounded-full whitespace-nowrap"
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
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86efac] bg-[#22c55e]/15 border border-[#22c55e]/40 hover:bg-[#22c55e]/25 px-3 py-1.5 rounded-full cursor-pointer whitespace-nowrap"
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
      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#0b453c] hover:bg-[#0e5a4d] border border-[#0e5a4d] px-3 py-1.5 rounded-full cursor-pointer whitespace-nowrap disabled:opacity-50"
    >
      <Bluetooth className="w-3.5 h-3.5 text-[#fb923c]" />
      <span>{connecting ? 'Connecting...' : 'Printer Connect'}</span>
    </button>
  );
}
