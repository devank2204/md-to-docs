import { describe, expect, it, vi } from 'vitest';
import {
  createDeviceStorageAdapter,
  type BrowserStorage,
} from '../../../apps/web/src/utils/deviceStorage';

function createMemoryStorage(): BrowserStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: (key) => { values.delete(key); },
  };
}

describe('device storage adapter', () => {
  it('reads, writes and removes values through the injected browser storage', () => {
    const adapter = createDeviceStorageAdapter(createMemoryStorage());

    adapter.storage.setItem('draft', 'markdown');
    expect(adapter.storage.getItem('draft')).toBe('markdown');
    adapter.storage.removeItem('draft');

    expect(adapter.storage.getItem('draft')).toBeNull();
    expect(adapter.health.getSnapshot()).toBe(true);
    expect(adapter.health.getLastFailedOperation()).toBeNull();
  });

  it('reports a failed write without throwing and recovers after a successful write', () => {
    let shouldFail = true;
    const browserStorage: BrowserStorage = {
      getItem: () => null,
      setItem: () => {
        if (shouldFail) throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    const adapter = createDeviceStorageAdapter(browserStorage);
    const listener = vi.fn();
    adapter.health.subscribe(listener);

    expect(() => adapter.storage.setItem('draft', 'markdown')).not.toThrow();
    expect(adapter.health.getSnapshot()).toBe(false);
    expect(adapter.health.getLastFailedOperation()).toBe('write');
    expect(listener).toHaveBeenCalledTimes(1);

    shouldFail = false;
    adapter.storage.setItem('draft', 'markdown');
    expect(adapter.health.getSnapshot()).toBe(true);
    expect(adapter.health.getLastFailedOperation()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('reports unavailable browser storage without interrupting reads or writes', () => {
    const adapter = createDeviceStorageAdapter(null);

    expect(adapter.storage.getItem('draft')).toBeNull();
    expect(() => adapter.storage.setItem('draft', 'markdown')).not.toThrow();
    expect(() => adapter.storage.removeItem('draft')).not.toThrow();
    expect(adapter.health.getSnapshot()).toBe(false);
    expect(adapter.health.getLastFailedOperation()).toBe('remove');
  });

  it('resolves browser storage lazily so server imports do not lock the adapter into an unavailable state', () => {
    let browserStorage: BrowserStorage | null = null;
    const adapter = createDeviceStorageAdapter(() => browserStorage);

    expect(adapter.storage.getItem('draft')).toBeNull();
    expect(adapter.health.getSnapshot()).toBe(false);

    browserStorage = createMemoryStorage();
    adapter.storage.setItem('draft', 'after-hydration');
    expect(adapter.storage.getItem('draft')).toBe('after-hydration');
    expect(adapter.health.getSnapshot()).toBe(true);
  });

  it('reports read and remove failures distinctly', () => {
    const browserStorage: BrowserStorage = {
      getItem: () => { throw new DOMException('Blocked', 'SecurityError'); },
      setItem: () => undefined,
      removeItem: () => { throw new DOMException('Blocked', 'SecurityError'); },
    };
    const adapter = createDeviceStorageAdapter(browserStorage);

    expect(adapter.storage.getItem('draft')).toBeNull();
    expect(adapter.health.getLastFailedOperation()).toBe('read');
    adapter.storage.removeItem('draft');
    expect(adapter.health.getLastFailedOperation()).toBe('remove');
  });
});
