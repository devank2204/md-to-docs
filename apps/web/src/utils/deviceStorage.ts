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

/**
 * Wrap browser storage without allowing quota/security errors to interrupt editing.
 * The adapter reports failed persistence separately so the UI can warn users.
 */
export function createDeviceStorageAdapter(
  browserStorage: BrowserStorage | null,
): DeviceStorageAdapter {
  let available = browserStorage !== null;
  let lastFailedOperation: StorageOperation | null = null;
  const listeners = new Set<() => void>();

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
      if (!browserStorage) {
        report(false, 'read');
        return null;
      }
      try {
        const value = browserStorage.getItem(key);
        report(true);
        return value;
      } catch {
        report(false, 'read');
        return null;
      }
    },
    setItem(key, value) {
      if (!browserStorage) {
        report(false, 'write');
        return;
      }
      try {
        browserStorage.setItem(key, value);
        report(true);
      } catch {
        report(false, 'write');
      }
    },
    removeItem(key) {
      if (!browserStorage) {
        report(false, 'remove');
        return;
      }
      try {
        browserStorage.removeItem(key);
        report(true);
      } catch {
        report(false, 'remove');
      }
    },
  };

  return { storage, health };
}

const adapter = createDeviceStorageAdapter(
  typeof localStorage === 'undefined' ? null : localStorage,
);

export const deviceStorage = adapter.storage;
export const deviceStorageHealth = adapter.health;
