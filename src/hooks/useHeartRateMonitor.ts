import { useCallback, useEffect, useRef, useState } from 'react';

export type HeartRateStatus = 'idle' | 'connecting' | 'connected' | 'unsupported' | 'error';

interface BluetoothRemoteGATTCharacteristicLike {
  startNotifications: () => Promise<unknown>;
  stopNotifications?: () => Promise<unknown>;
  addEventListener: (type: string, listener: (ev: Event) => void) => void;
  removeEventListener: (type: string, listener: (ev: Event) => void) => void;
  value?: DataView;
}

interface BluetoothDeviceLike {
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryService: (uuid: number | string) => Promise<{
        getCharacteristic: (uuid: number | string) => Promise<BluetoothRemoteGATTCharacteristicLike>;
      }>;
    }>;
    disconnect: () => void;
  };
  addEventListener: (type: string, listener: () => void) => void;
}

function parseHeartRate(value: DataView): number {
  const flags = value.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  return is16Bit ? value.getUint16(1, true) : value.getUint8(1);
}

export function useHeartRateMonitor() {
  const isSupported =
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as unknown as { bluetooth?: { requestDevice?: unknown } }).bluetooth?.requestDevice === 'function';

  const [bpm, setBpm] = useState<number | null>(null);
  const [status, setStatus] = useState<HeartRateStatus>(isSupported ? 'idle' : 'unsupported');
  const [error, setError] = useState<string>('');
  const samplesRef = useRef<number[]>([]);
  const deviceRef = useRef<BluetoothDeviceLike | null>(null);
  const charRef = useRef<BluetoothRemoteGATTCharacteristicLike | null>(null);

  const handleNotification = useCallback((ev: Event) => {
    const target = ev.target as unknown as BluetoothRemoteGATTCharacteristicLike;
    if (!target?.value) return;
    const nextBpm = parseHeartRate(target.value);
    if (nextBpm > 25 && nextBpm < 240) {
      setBpm(nextBpm);
      samplesRef.current.push(nextBpm);
    }
  }, []);

  const disconnect = useCallback(() => {
    if (charRef.current) {
      charRef.current.removeEventListener('characteristicvaluechanged', handleNotification);
      charRef.current = null;
    }
    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
    deviceRef.current = null;
    setBpm(null);
    setStatus(isSupported ? 'idle' : 'unsupported');
  }, [handleNotification, isSupported]);

  const connect = useCallback(async () => {
    if (!isSupported) {
      setStatus('unsupported');
      setError('Web Bluetooth is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    setStatus('connecting');
    setError('');
    try {
      const bt = (navigator as unknown as {
        bluetooth: { requestDevice: (opts: unknown) => Promise<BluetoothDeviceLike> };
      }).bluetooth;

      const device = await bt.requestDevice({
        filters: [{ services: ['heart_rate'] }],
      });
      deviceRef.current = device;

      device.addEventListener('gattserverdisconnected', () => {
        setBpm(null);
        setStatus('idle');
      });

      const server = await device.gatt?.connect();
      if (!server) throw new Error('Could not connect to GATT server');

      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic('heart_rate_measurement');
      charRef.current = characteristic;

      characteristic.addEventListener('characteristicvaluechanged', handleNotification);
      await characteristic.startNotifications();
      setStatus('connected');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection cancelled';
      setStatus('error');
      setError(
        msg.toLowerCase().includes('cancel')
          ? 'Bluetooth pairing cancelled.'
          : 'Could not connect to heart rate monitor.'
      );
    }
  }, [handleNotification, isSupported]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const avgBpm =
    samplesRef.current.length > 0
      ? Math.round(samplesRef.current.reduce((a, b) => a + b, 0) / samplesRef.current.length)
      : null;

  return {
    bpm,
    avgBpm,
    status,
    error,
    isSupported,
    connect,
    disconnect,
  };
}
