const BLE_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
];

const SAVED_PRINTER_KEY = 'cafe_qasim_ble_printer';

interface BluetoothDeviceLike {
  id: string;
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BluetoothGattServerLike>;
    disconnect: () => void;
  };
  addEventListener?: (type: string, cb: () => void) => void;
}

interface BluetoothGattServerLike {
  connected: boolean;
  getPrimaryService: (uuid: string) => Promise<BluetoothGattServiceLike>;
  getPrimaryServices?: () => Promise<BluetoothGattServiceLike[]>;
}

interface BluetoothGattServiceLike {
  getCharacteristics: () => Promise<BluetoothGattCharacteristicLike[]>;
}

interface BluetoothGattCharacteristicLike {
  properties: {
    write: boolean;
    writeWithoutResponse: boolean;
  };
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  writeValue?: (data: BufferSource) => Promise<void>;
}

interface NavigatorBluetoothLike {
  requestDevice: (options: {
    acceptAllDevices: boolean;
    optionalServices: string[];
  }) => Promise<BluetoothDeviceLike>;
  getDevices?: () => Promise<BluetoothDeviceLike[]>;
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isIosDevice()) return false;
  return 'bluetooth' in navigator && Boolean((navigator as unknown as { bluetooth?: NavigatorBluetoothLike }).bluetooth);
}

export function getSavedPrinterMeta(): { id: string; name: string } | null {
  try {
    const raw = localStorage.getItem(SAVED_PRINTER_KEY);
    return raw ? (JSON.parse(raw) as { id: string; name: string }) : null;
  } catch {
    return null;
  }
}

export class BluetoothThermalPrinter {
  private device: BluetoothDeviceLike | null = null;
  private characteristic: BluetoothGattCharacteristicLike | null = null;
  private onDisconnectCb?: () => void;

  onDisconnect(cb: () => void) {
    this.onDisconnectCb = cb;
  }

  get connected(): boolean {
    return Boolean(this.device?.gatt?.connected && this.characteristic);
  }

  get deviceName(): string | null {
    return this.device?.name || getSavedPrinterMeta()?.name || null;
  }

  private async connectDevice(device: BluetoothDeviceLike): Promise<void> {
    if (!device.gatt) throw new Error('GATT server not available on device.');
    const server = await device.gatt.connect();

    let writable: BluetoothGattCharacteristicLike | null = null;
    for (const uuid of BLE_PRINTER_SERVICES) {
      try {
        const service = await server.getPrimaryService(uuid);
        const chars = await service.getCharacteristics();
        const found = chars.find((c) => c.properties.writeWithoutResponse || c.properties.write);
        if (found) {
          writable = found;
          break;
        }
      } catch {
        // service not exposed on this printer, try next
      }
    }

    if (!writable && server.getPrimaryServices) {
      try {
        const allServices = await server.getPrimaryServices();
        for (const service of allServices) {
          const chars = await service.getCharacteristics();
          const found = chars.find((c) => c.properties.writeWithoutResponse || c.properties.write);
          if (found) {
            writable = found;
            break;
          }
        }
      } catch {
        // ignore
      }
    }

    if (!writable) {
      throw new Error('Printer par koi writable BLE characteristic nahi mili.');
    }

    this.device = device;
    this.characteristic = writable;
    try {
      localStorage.setItem(
        SAVED_PRINTER_KEY,
        JSON.stringify({ id: device.id, name: device.name || 'BLE Printer' })
      );
    } catch {
      // ignore
    }

    device.addEventListener?.('gattserverdisconnected', () => {
      this.characteristic = null;
      this.onDisconnectCb?.();
    });
  }

  async connectInteractive(): Promise<string> {
    if (!isWebBluetoothSupported()) {
      throw new Error('Web Bluetooth is browser par support nahi karta. Browser Print fallback istemal karein.');
    }
    const bt = (navigator as unknown as { bluetooth: NavigatorBluetoothLike }).bluetooth;
    const device = await bt.requestDevice({
      acceptAllDevices: true,
      optionalServices: BLE_PRINTER_SERVICES,
    });
    await this.connectDevice(device);
    return device.name || 'BLE Printer';
  }

  async tryReconnect(): Promise<string | null> {
    if (!isWebBluetoothSupported()) return null;
    const saved = getSavedPrinterMeta();
    if (!saved) return null;
    const bt = (navigator as unknown as { bluetooth: NavigatorBluetoothLike }).bluetooth;
    if (!bt.getDevices) return null;
    try {
      const devices = await bt.getDevices();
      const match = devices.find((d) => d.id === saved.id);
      if (!match) return null;
      await this.connectDevice(match);
      return match.name || saved.name;
    } catch {
      return null;
    }
  }

  disconnect(): void {
    try {
      this.device?.gatt?.disconnect();
    } catch {
      // ignore
    }
    this.characteristic = null;
    this.device = null;
  }

  async writeBytes(data: Uint8Array): Promise<void> {
    if (!this.characteristic || !this.device?.gatt?.connected) {
      throw new Error('Printer connect nahi hai.');
    }

    const chunkSize = 120;
    for (let offset = 0; offset < data.length; offset += chunkSize) {
      const slice = data.slice(offset, offset + chunkSize);
      if (this.characteristic.properties.writeWithoutResponse && this.characteristic.writeValueWithoutResponse) {
        await this.characteristic.writeValueWithoutResponse(slice);
      } else if (this.characteristic.writeValue) {
        await this.characteristic.writeValue(slice);
      } else {
        throw new Error('Characteristic write method unavailable.');
      }
      await new Promise((r) => setTimeout(r, 30));
    }
  }
}
