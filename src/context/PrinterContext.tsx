import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  BluetoothThermalPrinter,
  isIosDevice,
  isWebBluetoothSupported,
} from '../printing/bluetoothPrinter';
import { buildOrderReceiptBytes, buildTestReceiptBytes } from '../printing/receipt';
import type { Order, Settings } from '../types/db';
import { useToast } from './ToastContext';

interface PrinterContextValue {
  connected: boolean;
  connecting: boolean;
  deviceName: string | null;
  bleSupported: boolean;
  isIos: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  printOrder: (
    order: Order,
    settings: Settings,
    copyType?: 'customer' | 'kitchen'
  ) => Promise<{ method: 'bluetooth' | 'fallback' }>;
  printTestReceipt: (settings: Settings) => Promise<{ method: 'bluetooth' | 'fallback' }>;
}

const PrinterContext = createContext<PrinterContextValue | null>(null);

function isBleUserCancelled(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
  return name === 'NotFoundError' || name === 'AbortError' || /cancel/i.test(msg);
}

export function PrinterProvider({ children }: { children: React.ReactNode }) {
  const printerRef = useRef(new BluetoothThermalPrinter());
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const { showToast } = useToast();

  const bleSupported = isWebBluetoothSupported();
  const isIos = isIosDevice();

  useEffect(() => {
    const printer = printerRef.current;
    printer.onDisconnect(() => {
      setConnected(false);
      showToast('Bluetooth printer disconnect ho gaya', 'info');
    });

    printer.tryReconnect().then((name) => {
      if (name) {
        setConnected(true);
        setDeviceName(name);
      }
    });
  }, [showToast]);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const name = await printerRef.current.connectInteractive();
      setConnected(true);
      setDeviceName(name);
      showToast(`Printer connect ho gaya: ${name}`, 'success');
    } catch (err) {
      if (isBleUserCancelled(err)) {
        showToast('Printer selection cancel ho gayi.', 'info');
      } else {
        const msg = err instanceof Error ? err.message : 'Printer connect nahi ho saka';
        showToast(msg, 'error');
      }
    } finally {
      setConnecting(false);
    }
  }, [showToast]);

  const disconnect = useCallback(() => {
    printerRef.current.disconnect();
    setConnected(false);
    setDeviceName(null);
  }, []);

  const printOrder = useCallback(
    async (
      order: Order,
      settings: Settings,
      copyType: 'customer' | 'kitchen' = 'customer'
    ): Promise<{ method: 'bluetooth' | 'fallback' }> => {
      if (printerRef.current.connected) {
        try {
          const bytes = buildOrderReceiptBytes(order, settings, copyType);
          await printerRef.current.writeBytes(bytes);
          return { method: 'bluetooth' };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Bluetooth print failed';
          showToast(`${msg} — Browser print khol rahe hain`, 'info');
        }
      }
      return { method: 'fallback' };
    },
    [showToast]
  );

  const printTestReceipt = useCallback(
    async (settings: Settings): Promise<{ method: 'bluetooth' | 'fallback' }> => {
      if (printerRef.current.connected) {
        try {
          const bytes = buildTestReceiptBytes(settings);
          await printerRef.current.writeBytes(bytes);
          showToast('Test receipt Bluetooth printer par bhej di gayi!', 'success');
          return { method: 'bluetooth' };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Test print failed';
          showToast(`${msg} — System Print fallback active hai.`, 'info');
        }
      }
      return { method: 'fallback' };
    },
    [showToast]
  );

  return (
    <PrinterContext.Provider
      value={{
        connected,
        connecting,
        deviceName,
        bleSupported,
        isIos,
        connect,
        disconnect,
        printOrder,
        printTestReceipt,
      }}
    >
      {children}
    </PrinterContext.Provider>
  );
}

export function usePrinter() {
  const ctx = useContext(PrinterContext);
  if (!ctx) throw new Error('usePrinter must be used within PrinterProvider');
  return ctx;
}
