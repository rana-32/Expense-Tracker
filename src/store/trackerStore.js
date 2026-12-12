import {
  ensureDefaultCategories,
  OTHERS_CATEGORY_ID,
  DEFAULT_CATEGORY_IDS,
  getCategoryMap,
} from '../lib/categories.js';
import { createId, resolveRecordId } from '../lib/id.js';
import { isValidISODate } from '../lib/date.js';
import { KEYS, isStorageAvailable, readJSON, writeJSON, removeKey } from '../lib/storage.js';

const DEFAULT_SETTINGS = {
  theme: 'system',
  createdAt: new Date().toISOString(),
};

const THEMES = ['light', 'dark', 'system'];

function sanitizeNote(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 120);
}

function sanitizeAmount(value) {
  const numeric = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric * 100) / 100;
}

function sanitizeRecord(raw, seen, fallbackCategoryId) {
  if (!raw || typeof raw !== 'object') return null;
  const amount = sanitizeAmount(raw.amount);
  if (amount === null) return null;
  if (!isValidISODate(raw.date)) return null;

  const now = new Date().toISOString();
  const record = {
    id: resolveRecordId(raw.id, seen),
    amount,
    date: raw.date,
    note: sanitizeNote(raw.note),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };

  if (fallbackCategoryId) {
    record.categoryId = typeof raw.categoryId === 'string' && raw.categoryId
      ? raw.categoryId
      : fallbackCategoryId;
  }

  return record;
}

function sanitizeRecordList(raw, fallbackCategoryId) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw
    .map((item) => sanitizeRecord(item, seen, fallbackCategoryId))
    .filter(Boolean);
}

function sanitizeCategory(raw, seen, isDefault) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 32) : '';
  if (!name) return null;

  return {
    id: resolveRecordId(raw.id, seen),
    name,
    icon: typeof raw.icon === 'string' && raw.icon ? raw.icon : 'tag',
    color: typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#7C8296',
    isDefault: Boolean(isDefault ?? raw.isDefault),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString(),
  };
}

function sanitizeCategories(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const sanitized = list
    .map((item) => sanitizeCategory(item, seen, item?.isDefault))
    .filter(Boolean);
  return ensureDefaultCategories(sanitized);
}

export function sanitizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_SETTINGS,
    ...source,
    theme: THEMES.includes(source.theme) ? source.theme : DEFAULT_SETTINGS.theme,
  };
}

function sanitizePerson(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 60);
}

function sanitizeDebtRecord(raw, seen) {
  if (!raw || typeof raw !== 'object') return null;
  const amount = sanitizeAmount(raw.amount);
  if (amount === null) return null;
  if (!isValidISODate(raw.date)) return null;

  const person = sanitizePerson(raw.person);
  if (!person) return null;

  const now = new Date().toISOString();
  return {
    id: resolveRecordId(raw.id, seen),
    person,
    amount,
    date: raw.date,
    note: sanitizeNote(raw.note),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
}

function sanitizeDebtList(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.map((item) => sanitizeDebtRecord(item, seen)).filter(Boolean);
}

function sanitizePaymentRecord(raw, seen, validRecordIds) {
  if (!raw || typeof raw !== 'object') return null;
  const amount = sanitizeAmount(raw.amount);
  if (amount === null) return null;
  if (!isValidISODate(raw.date)) return null;

  // A payment without a surviving parent record would be invisible and
  // unmanageable, so orphaned payments are dropped on load.
  const recordId = typeof raw.recordId === 'string' ? raw.recordId : '';
  if (!recordId || !validRecordIds.has(recordId)) return null;

  const now = new Date().toISOString();
  return {
    id: resolveRecordId(raw.id, seen),
    recordId,
    amount,
    date: raw.date,
    note: sanitizeNote(raw.note),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
}

function sanitizePaymentList(raw, validRecordIds) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw
    .map((item) => sanitizePaymentRecord(item, seen, validRecordIds))
    .filter(Boolean);
}

function loadState() {
  const categories = sanitizeCategories(readJSON(KEYS.categories, null));

  const validCategoryIds = new Set(categories.map((category) => category.id));
  const expenses = sanitizeRecordList(readJSON(KEYS.expenses, null), OTHERS_CATEGORY_ID).map(
    (expense) =>
      validCategoryIds.has(expense.categoryId)
        ? expense
        : { ...expense, categoryId: OTHERS_CATEGORY_ID }
  );

  const incomes = sanitizeRecordList(readJSON(KEYS.income, null), null);

  const debts = sanitizeDebtList(readJSON(KEYS.debts, null));
  const lendings = sanitizeDebtList(readJSON(KEYS.lendings, null));
  const validDebtIds = new Set([...debts, ...lendings].map((record) => record.id));
  const debtPayments = sanitizePaymentList(readJSON(KEYS.debtPayments, null), validDebtIds);

  return {
    expenses,
    incomes,
    categories,
    debts,
    lendings,
    debtPayments,
    settings: sanitizeSettings(readJSON(KEYS.settings, null)),
    ready: true,
  };
}

let state = {
  expenses: [],
  incomes: [],
  categories: [],
  debts: [],
  lendings: [],
  debtPayments: [],
  settings: DEFAULT_SETTINGS,
  ready: false,
  lastError: null,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener(state));
}

function commit(next) {
  state = { ...state, ...next, ready: true, lastError: null };
  emit();
}

function fail(error, key) {
  state = {
    ...state,
    lastError: {
      code: error?.code || 'WRITE_FAILED',
      message: error?.message || 'Could not save your changes.',
      key,
      at: Date.now(),
    },
  };
  emit();
  throw error;
}

function persist(pairs) {
  for (const [key, value] of pairs) {
    writeJSON(key, value);
  }
}

export function initializeStore() {
  if (state.ready) return state;
  const loaded = loadState();
  state = { ...loaded, lastError: null };

  // First run: persist the seeded defaults so keys exist and ids are stable.
  try {
    if (!Array.isArray(readJSON(KEYS.categories, null))) {
      writeJSON(KEYS.categories, state.categories);
    }
    if (!readJSON(KEYS.settings, null)) {
      writeJSON(KEYS.settings, state.settings);
    }
    if (!Array.isArray(readJSON(KEYS.expenses, null))) {
      writeJSON(KEYS.expenses, []);
    }
    if (!Array.isArray(readJSON(KEYS.income, null))) {
      writeJSON(KEYS.income, []);
    }
    if (!Array.isArray(readJSON(KEYS.debts, null))) {
      writeJSON(KEYS.debts, []);
    }
    if (!Array.isArray(readJSON(KEYS.lendings, null))) {
      writeJSON(KEYS.lendings, []);
    }
    if (!Array.isArray(readJSON(KEYS.debtPayments, null))) {
      writeJSON(KEYS.debtPayments, []);
    }
  } catch {
    // Storage blocked; the app still works in-memory for this session.
  }

  emit();
  return state;
}

export function isReady() {
  return state.ready;
}

export function reloadFromStorage() {
  const loaded = loadState();
  state = { ...loaded, lastError: state.lastError };
  emit();
}

/* ---------------------------------- expenses --------------------------------- */

export function addExpense(input) {
  const now = new Date().toISOString();
  const expense = {
    id: createId(),
    amount: input.amount,
    categoryId: input.categoryId,
    date: input.date,
    note: sanitizeNote(input.note),
    createdAt: now,
    updatedAt: now,
  };
  const expenses = [expense, ...state.expenses];
  try {
    persist([[KEYS.expenses, expenses]]);
  } catch (error) {
    fail(error, KEYS.expenses);
  }
  commit({ expenses });
  return expense;
}

export function updateExpense(id, patch) {
  let found = null;
  const expenses = state.expenses.map((expense) => {
    if (expense.id !== id) return expense;
    found = {
      ...expense,
      ...patch,
      note: patch.note !== undefined ? sanitizeNote(patch.note) : expense.note,
      updatedAt: new Date().toISOString(),
    };
    return found;
  });
  if (!found) throw new Error('Expense not found');
  try {
    persist([[KEYS.expenses, expenses]]);
  } catch (error) {
    fail(error, KEYS.expenses);
  }
  commit({ expenses });
  return found;
}

export function deleteExpense(id) {
  const expenses = state.expenses.filter((expense) => expense.id !== id);
  try {
    persist([[KEYS.expenses, expenses]]);
  } catch (error) {
    fail(error, KEYS.expenses);
  }
  commit({ expenses });
}

/* ----------------------------------- income ---------------------------------- */

export function addIncome(input) {
  const now = new Date().toISOString();
  const income = {
    id: createId(),
    amount: input.amount,
    date: input.date,
    note: sanitizeNote(input.note),
    createdAt: now,
    updatedAt: now,
  };
  const incomes = [income, ...state.incomes];
  try {
    persist([[KEYS.income, incomes]]);
  } catch (error) {
    fail(error, KEYS.income);
  }
  commit({ incomes });
  return income;
}

export function updateIncome(id, patch) {
  let found = null;
  const incomes = state.incomes.map((income) => {
    if (income.id !== id) return income;
    found = {
      ...income,
      ...patch,
      note: patch.note !== undefined ? sanitizeNote(patch.note) : income.note,
      updatedAt: new Date().toISOString(),
    };
    return found;
  });
  if (!found) throw new Error('Income record not found');
  try {
    persist([[KEYS.income, incomes]]);
  } catch (error) {
    fail(error, KEYS.income);
  }
  commit({ incomes });
  return found;
}

export function deleteIncome(id) {
  const incomes = state.incomes.filter((income) => income.id !== id);
  try {
    persist([[KEYS.income, incomes]]);
  } catch (error) {
    fail(error, KEYS.income);
  }
  commit({ incomes });
}

/* ------------------------------ debts & lendings ----------------------------- */

function isDebtKind(kind) {
  return kind === 'debt' || kind === 'lending';
}

function debtKeyFor(kind) {
  if (kind === 'debt') return KEYS.debts;
  if (kind === 'lending') return KEYS.lendings;
  throw new Error('Unknown debt kind');
}

function listFor(kind) {
  return kind === 'debt' ? state.debts : state.lendings;
}

export function addDebtRecord(kind, input) {
  if (!isDebtKind(kind)) throw new Error('Unknown debt kind');
  const now = new Date().toISOString();
  const record = {
    id: createId(),
    person: sanitizePerson(input.person),
    amount: input.amount,
    date: input.date,
    note: sanitizeNote(input.note),
    createdAt: now,
    updatedAt: now,
  };
  const list = [record, ...listFor(kind)];
  const key = debtKeyFor(kind);
  try {
    persist([[key, list]]);
  } catch (error) {
    fail(error, key);
  }
  commit(kind === 'debt' ? { debts: list } : { lendings: list });
  return record;
}

export function updateDebtRecord(kind, id, patch) {
  if (!isDebtKind(kind)) throw new Error('Unknown debt kind');
  let found = null;
  const list = listFor(kind).map((record) => {
    if (record.id !== id) return record;
    found = {
      ...record,
      ...patch,
      person: patch.person !== undefined ? sanitizePerson(patch.person) : record.person,
      note: patch.note !== undefined ? sanitizeNote(patch.note) : record.note,
      updatedAt: new Date().toISOString(),
    };
    return found;
  });
  if (!found) throw new Error('Record not found');

  const key = debtKeyFor(kind);
  try {
    persist([[key, list]]);
  } catch (error) {
    fail(error, key);
  }
  commit(kind === 'debt' ? { debts: list } : { lendings: list });
  return found;
}

export function deleteDebtRecord(kind, id) {
  if (!isDebtKind(kind)) throw new Error('Unknown debt kind');
  const list = listFor(kind).filter((record) => record.id !== id);
  const payments = state.debtPayments.filter((payment) => payment.recordId !== id);

  const key = debtKeyFor(kind);
  // Payments are removed alongside the record so no orphan history remains.
  try {
    persist([
      [key, list],
      [KEYS.debtPayments, payments],
    ]);
  } catch (error) {
    fail(error, key);
  }
  commit(kind === 'debt' ? { debts: list, debtPayments: payments } : { lendings: list, debtPayments: payments });
  return { removedPayments: state.debtPayments.length - payments.length };
}

export function addDebtPayment(input) {
  const now = new Date().toISOString();
  const payment = {
    id: createId(),
    recordId: input.recordId,
    amount: input.amount,
    date: input.date,
    note: sanitizeNote(input.note),
    createdAt: now,
    updatedAt: now,
  };
  const payments = [payment, ...state.debtPayments];
  try {
    persist([[KEYS.debtPayments, payments]]);
  } catch (error) {
    fail(error, KEYS.debtPayments);
  }
  commit({ debtPayments: payments });
  return payment;
}

export function updateDebtPayment(id, patch) {
  let found = null;
  const payments = state.debtPayments.map((payment) => {
    if (payment.id !== id) return payment;
    found = {
      ...payment,
      ...patch,
      note: patch.note !== undefined ? sanitizeNote(patch.note) : payment.note,
      updatedAt: new Date().toISOString(),
    };
    return found;
  });
  if (!found) throw new Error('Payment not found');
  try {
    persist([[KEYS.debtPayments, payments]]);
  } catch (error) {
    fail(error, KEYS.debtPayments);
  }
  commit({ debtPayments: payments });
  return found;
}

export function deleteDebtPayment(id) {
  const payments = state.debtPayments.filter((payment) => payment.id !== id);
  try {
    persist([[KEYS.debtPayments, payments]]);
  } catch (error) {
    fail(error, KEYS.debtPayments);
  }
  commit({ debtPayments: payments });
}

/* --------------------------------- categories -------------------------------- */

export function addCategory(input) {
  const category = {
    id: createId(),
    name: String(input.name).trim().slice(0, 32),
    color: input.color,
    icon: input.icon,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };
  const categories = [...state.categories, category];
  try {
    persist([[KEYS.categories, categories]]);
  } catch (error) {
    fail(error, KEYS.categories);
  }
  commit({ categories });
  return category;
}

export function updateCategory(id, patch) {
  const target = state.categories.find((category) => category.id === id);
  if (!target) throw new Error('Category not found');
  if (target.isDefault) throw new Error('Default categories cannot be edited');

  const categories = state.categories.map((category) =>
    category.id === id
      ? { ...category, name: String(patch.name ?? category.name).trim().slice(0, 32), color: patch.color ?? category.color, icon: patch.icon ?? category.icon }
      : category
  );
  try {
    persist([[KEYS.categories, categories]]);
  } catch (error) {
    fail(error, KEYS.categories);
  }
  commit({ categories });
}

export function deleteCategoryAndReassign(id, targetId) {
  const target = state.categories.find((category) => category.id === id);
  if (!target) throw new Error('Category not found');
  if (target.isDefault) throw new Error('Default categories cannot be deleted');
  if (!state.categories.some((category) => category.id === targetId)) {
    throw new Error('Choose a category to move the expenses to');
  }
  if (targetId === id) {
    throw new Error('Choose a different category to move the expenses to');
  }

  const moved = state.expenses.filter((expense) => expense.categoryId === id).length;
  const categories = state.categories.filter((category) => category.id !== id);
  const expenses = state.expenses.map((expense) =>
    expense.categoryId === id ? { ...expense, categoryId: targetId, updatedAt: new Date().toISOString() } : expense
  );

  // Both keys are written together so a failure cannot orphan expenses.
  try {
    persist([
      [KEYS.categories, categories],
      [KEYS.expenses, expenses],
    ]);
  } catch (error) {
    fail(error, KEYS.categories);
  }
  commit({ categories, expenses });
  return { moved };
}

/* ---------------------------------- settings --------------------------------- */

export function updateSettings(patch) {
  const settings = sanitizeSettings({ ...state.settings, ...patch });
  try {
    persist([[KEYS.settings, settings]]);
  } catch (error) {
    fail(error, KEYS.settings);
  }
  commit({ settings });
  return settings;
}

/* -------------------------------- bulk actions ------------------------------- */

export function replaceAll(snapshot) {
  const categories = sanitizeCategories(snapshot?.categories);
  const validCategoryIds = new Set(categories.map((category) => category.id));

  const expenses = sanitizeRecordList(snapshot?.expenses, OTHERS_CATEGORY_ID).map((expense) =>
    validCategoryIds.has(expense.categoryId) ? expense : { ...expense, categoryId: OTHERS_CATEGORY_ID }
  );
  const incomes = sanitizeRecordList(snapshot?.incomes, null);
  const settings = sanitizeSettings(snapshot?.settings);

  const debts = sanitizeDebtList(snapshot?.debts);
  const lendings = sanitizeDebtList(snapshot?.lendings);
  const validDebtIds = new Set([...debts, ...lendings].map((record) => record.id));
  const debtPayments = sanitizePaymentList(snapshot?.debtPayments, validDebtIds);

  try {
    persist([
      [KEYS.categories, categories],
      [KEYS.expenses, expenses],
      [KEYS.income, incomes],
      [KEYS.settings, settings],
      [KEYS.debts, debts],
      [KEYS.lendings, lendings],
      [KEYS.debtPayments, debtPayments],
    ]);
  } catch (error) {
    fail(error, KEYS.expenses);
  }

  commit({ categories, expenses, incomes, settings, debts, lendings, debtPayments });
  return {
    expenses: expenses.length,
    incomes: incomes.length,
    categories: categories.length,
    debts: debts.length,
    lendings: lendings.length,
    debtPayments: debtPayments.length,
  };
}

export function clearAllData() {
  const categories = ensureDefaultCategories([]);
  const settings = { ...DEFAULT_SETTINGS, createdAt: new Date().toISOString() };

  try {
    persist([
      [KEYS.expenses, []],
      [KEYS.income, []],
      [KEYS.categories, categories],
      [KEYS.settings, settings],
      [KEYS.debts, []],
      [KEYS.lendings, []],
      [KEYS.debtPayments, []],
    ]);
  } catch (error) {
    fail(error, KEYS.expenses);
  }

  commit({
    expenses: [],
    incomes: [],
    categories,
    settings,
    debts: [],
    lendings: [],
    debtPayments: [],
  });
}

export function resetCategoryDefaults() {
  const categories = ensureDefaultCategories(state.categories);
  try {
    persist([[KEYS.categories, categories]]);
  } catch (error) {
    fail(error, KEYS.categories);
  }
  commit({ categories });
}

export function getStorageSnapshot() {
  return {
    app: 'expense-tracker',
    version: 2,
    expenses: state.expenses,
    incomes: state.incomes,
    categories: state.categories,
    settings: state.settings,
    debts: state.debts,
    lendings: state.lendings,
    debtPayments: state.debtPayments,
  };
}

export function getCategoryUsage() {
  const usage = new Map();
  state.expenses.forEach((expense) => {
    usage.set(expense.categoryId, (usage.get(expense.categoryId) || 0) + 1);
  });
  return usage;
}

export function canDeleteCategory(id) {
  const target = state.categories.find((category) => category.id === id);
  if (!target || target.isDefault) return { allowed: false, reason: 'Default categories are protected.' };
  if (state.categories.length <= 1) return { allowed: false, reason: 'At least one category is required.' };
  return { allowed: true };
}

export function defaultReassignTarget(id) {
  const map = getCategoryMap(state.categories);
  const others = map.get(OTHERS_CATEGORY_ID);
  if (others && others.id !== id) return others.id;
  const fallback = state.categories.find((category) => category.id !== id && category.isDefault);
  if (fallback) return fallback.id;
  return state.categories.find((category) => category.id !== id)?.id || '';
}

export function exportSnapshot() {
  return getStorageSnapshot();
}

export function storageAvailable() {
  return isStorageAvailable();
}

export { KEYS, DEFAULT_CATEGORY_IDS, DEFAULT_SETTINGS, removeKey };