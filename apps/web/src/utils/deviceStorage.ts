import type { StateStorage } from 'zustand/middleware';

type StorageOperation = 'read' | 'write' | 'remove';

export interface DeviceStorageHealth {
  subscribe(listener: () => void): () => void;
  getSnapshot(): boolean;
  getLastFailedOperation(): StorageOperation | null;
}

export interface DeviceStorageAdapter {
  storage: StateStorage;
  health: DeviceStorageHealth;
}

export type BrowserStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type BrowserStorageProvider = BrowserStorage | null | (() => BrowserStorage | null);

/**
 * Wrap browser storage without allowing quota/security errors to interrupt editing.
 * Resolve storage lazily so server-side imports do not capture an unavailable global.
 */
export function createDeviceStorageAdapter(
  browserStorage: BrowserStorageProvider,
): DeviceStorageAdapter {
  let available = true;
  let lastFailedOperation: StorageOperation | null = null;
  const listeners = new Set<() => void>();

  const resolveStorage = (): BrowserStorage | null => {
    try {
      return typeof browserStorage === 'function' ? browserStorage() : browserStorage;
    } catch {
      return null;
    }
  };

  function report(nextAvailable: boolean, operation: StorageOperation | null = null) {
    if (available === nextAvailable && lastFailedOperation === operation) return;
    available = nextAvailable;
    lastFailedOperation = operation;
    listeners.forEach((listener) => listener());
  }

  const health: DeviceStorageHealth = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => available,
    getLastFailedOperation: () => lastFailedOperation,
  };

  const storage: StateStorage = {
    getItem(key) {
      const resolved = resolveStorage();
      if (!resolved) {
        report(false, 'read');
        return null;
      }
      try {
        const value = resolved.getItem(key);
        report(true);
        return value;
      } catch {
        report(false, 'read');
        return null;
      }
    },
    setItem(key, value) {
      const resolved = resolveStorage();
      if (!resolved) {
        report(false, 'write');
        return;
      }
      try {
        resolved.setItem(key, value);
        report(true);
      } catch {
        report(false, 'write');
      }
    },
    removeItem(key) {
      const resolved = resolveStorage();
      if (!resolved) {
        report(false, 'remove');
        return;
      }
      try {
        resolved.removeItem(key);
        report(true);
      } catch {
        report(false, 'remove');
      }
    },
  };

  return { storage, health };
}

const adapter = createDeviceStorageAdapter(() =>
  typeof localStorage === 'undefined' ? null : localStorage,
);

export const deviceStorage = adapter.storage;
export const deviceStorageHealth = adapter.health;
