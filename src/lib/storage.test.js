import { beforeEach, describe, expect, it, vi } from 'vitest';

function createStorageMock() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key: (index) => Array.from(map.keys())[index] ?? null,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
    clear: () => map.clear(),
    __dump: () => Object.fromEntries(map),
  };
}

async function loadStorageModule() {
  vi.resetModules();
  return import('./storage.js');
}

describe('readJSON', () => {
  let storage;
  beforeEach(() => {
    storage = createStorageMock();
    globalThis.window = { localStorage: storage };
  });

  it('returns the fallback for a missing key', async () => {
    const { readJSON } = await loadStorageModule();
    expect(readJSON('missing', [])).toEqual([]);
  });

  it('parses stored JSON', async () => {
    const { readJSON } = await loadStorageModule();
    storage.setItem('k', JSON.stringify([{ id: 1 }]));
    expect(readJSON('k', [])).toEqual([{ id: 1 }]);
  });

  it('recovers from corrupt JSON without throwing and keeps a copy', async () => {
    const { readJSON } = await loadStorageModule();
    storage.setItem('expenseTracker_expenses', '{not json');
    const result = readJSON('expenseTracker_expenses', []);
    expect(result).toEqual([]);
    const keys = Object.keys(storage.__dump());
    expect(keys).toContain('expenseTracker_expenses');
    expect(keys.some((key) => key.startsWith('expenseTracker_expenses__corrupt__'))).toBe(true);
  });

  it('treats an empty string as absent', async () => {
    const { readJSON } = await loadStorageModule();
    storage.setItem('k', '');
    expect(readJSON('k', 'fallback')).toBe('fallback');
  });

  it('returns the fallback when storage is unavailable', async () => {
    globalThis.window = undefined;
    const { readJSON } = await loadStorageModule();
    expect(readJSON('k', 'fallback')).toBe('fallback');
  });
});

describe('writeJSON', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createStorageMock() };
  });

  it('stringifies and stores values', async () => {
    const { writeJSON, readJSON } = await loadStorageModule();
    writeJSON('k', { a: 1 });
    expect(readJSON('k', null)).toEqual({ a: 1 });
  });

  it('throws a quota-coded error when setItem fails', async () => {
    const { writeJSON, STORAGE_ERROR } = await loadStorageModule();
    const quota = new Error('full');
    quota.name = 'QuotaExceededError';
    window.localStorage.setItem = () => {
      throw quota;
    };
    expect(() => writeJSON('k', {})).toThrow(/full/i);
    try {
      writeJSON('k', {});
    } catch (error) {
      expect(error.code).toBe(STORAGE_ERROR.QUOTA);
    }
  });

  it('throws UNAVAILABLE when storage is missing', async () => {
    globalThis.window = undefined;
    const { writeJSON, STORAGE_ERROR } = await loadStorageModule();
    try {
      writeJSON('k', {});
      throw new Error('should have thrown');
    } catch (error) {
      expect(error.code).toBe(STORAGE_ERROR.UNAVAILABLE);
    }
  });
});

describe('isStorageAvailable', () => {
  it('returns true when probe writes succeed', async () => {
    globalThis.window = { localStorage: createStorageMock() };
    const { isStorageAvailable } = await loadStorageModule();
    expect(isStorageAvailable()).toBe(true);
  });

  it('returns false when writes are blocked', async () => {
    globalThis.window = {
      localStorage: {
        setItem: () => {
          throw new Error('blocked');
        },
        removeItem: () => {},
      },
    };
    const { isStorageAvailable } = await loadStorageModule();
    expect(isStorageAvailable()).toBe(false);
  });
});

describe('storageUsageBytes', () => {
  it('counts only tracker keys', async () => {
    const store = createStorageMock();
    globalThis.window = { localStorage: store };
    const { storageUsageBytes } = await loadStorageModule();
    store.setItem('expenseTracker_expenses', '[1,2,3]');
    store.setItem('unrelated', 'xxxxxxxxxxxxxxxx');
    const bytes = storageUsageBytes();
    expect(bytes).toBeGreaterThan(0);
    expect(bytes).toBeLessThan(200);
  });
});