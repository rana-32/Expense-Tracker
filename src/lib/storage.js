export const KEYS = {
  expenses: 'expenseTracker_expenses',
  income: 'expenseTracker_income',
  categories: 'expenseTracker_categories',
  settings: 'expenseTracker_settings',
  debts: 'expenseTracker_debts',
  lendings: 'expenseTracker_lendings',
  debtPayments: 'expenseTracker_debtPayments',
  trash: 'expenseTracker_trash',
};

export const STORAGE_ERROR = {
  UNAVAILABLE: 'UNAVAILABLE',
  QUOTA: 'QUOTA_EXCEEDED',
  WRITE_FAILED: 'WRITE_FAILED',
};

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable() {
  const storage = getStorage();
  if (!storage) return false;
  const probe = '__expenseTracker_probe__';
  try {
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function isQuotaError(error) {
  if (!error) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function stashCorruptPayload(key, raw) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(`${key}__corrupt__${Date.now()}`, raw);
  } catch {
    // best effort only; never let recovery break the app
  }
}

export function readJSON(key, fallback) {
  const storage = getStorage();
  if (!storage) return fallback;

  let raw;
  try {
    raw = storage.getItem(key);
  } catch {
    return fallback;
  }

  if (raw === null || raw === undefined || raw === '') return fallback;

  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed;
  } catch {
    stashCorruptPayload(key, raw);
    return fallback;
  }
}

export function writeJSON(key, value) {
  const storage = getStorage();
  if (!storage) {
    const error = new Error('Local storage is not available');
    error.code = STORAGE_ERROR.UNAVAILABLE;
    throw error;
  }
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    const wrapped = new Error(
      isQuotaError(error) ? 'Local storage is full' : 'Could not save to local storage'
    );
    wrapped.code = isQuotaError(error) ? STORAGE_ERROR.QUOTA : STORAGE_ERROR.WRITE_FAILED;
    throw wrapped;
  }
}

export function removeKey(key) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

export function storageUsageBytes() {
  const storage = getStorage();
  if (!storage) return 0;
  let total = 0;
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key || !key.startsWith('expenseTracker')) continue;
      const value = storage.getItem(key);
      total += key.length + (value ? value.length : 0);
    }
  } catch {
    return total;
  }
  return total * 2;
}

export function isTrackerKey(key) {
  return Object.values(KEYS).includes(key);
}