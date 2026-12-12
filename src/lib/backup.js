import { todayISO } from './date.js';
import { ensureDefaultCategories, OTHERS_CATEGORY_ID } from './categories.js';
import { resolveRecordId } from './id.js';
import { isValidISODate } from './date.js';

export const BACKUP_APP_ID = 'expense-tracker';
export const BACKUP_VERSION = 2;

export function buildExportPayload(snapshot) {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    expenses: snapshot.expenses || [],
    incomes: snapshot.incomes || [],
    categories: snapshot.categories || [],
    settings: snapshot.settings || {},
    debts: snapshot.debts || [],
    lendings: snapshot.lendings || [],
    debtPayments: snapshot.debtPayments || [],
  };
}

export function buildBackupFilename(date = todayISO()) {
  return `expense-tracker-backup-${date}.json`;
}

export function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeAmount(value) {
  const numeric = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric * 100) / 100;
}

function normalizeNote(value) {
  return typeof value === 'string' ? value.trim().slice(0, 120) : '';
}

function normalizeRecord(raw, seen, { withCategory } = {}) {
  if (!raw || typeof raw !== 'object') return { record: null, reason: 'not an object' };
  const amount = normalizeAmount(raw.amount);
  if (amount === null) return { record: null, reason: 'invalid amount' };
  if (!isValidISODate(raw.date)) return { record: null, reason: 'invalid date' };

  const now = new Date().toISOString();
  const record = {
    id: resolveRecordId(raw.id, seen),
    amount,
    date: raw.date,
    note: normalizeNote(raw.note),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
  if (withCategory) {
    record.categoryId = typeof raw.categoryId === 'string' ? raw.categoryId : '';
  }
  return { record, reason: null };
}

function normalizeDebtRecord(raw, seen) {
  if (!raw || typeof raw !== 'object') return { record: null, reason: 'not an object' };
  const amount = normalizeAmount(raw.amount);
  if (amount === null) return { record: null, reason: 'invalid amount' };
  if (!isValidISODate(raw.date)) return { record: null, reason: 'invalid date' };

  const person = typeof raw.person === 'string' ? raw.person.trim().slice(0, 60) : '';
  if (!person) return { record: null, reason: 'missing person' };

  const now = new Date().toISOString();
  return {
    record: {
      id: resolveRecordId(raw.id, seen),
      person,
      amount,
      date: raw.date,
      note: normalizeNote(raw.note),
      createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
    },
    reason: null,
  };
}

function normalizeDebtList(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const records = [];
  const skipped = [];

  list.forEach((item, index) => {
    const { record, reason } = normalizeDebtRecord(item, seen);
    if (!record) {
      skipped.push({ index, reason });
      return;
    }
    records.push(record);
  });

  return { records, skipped };
}

function normalizePayments(raw, validRecordIds) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const records = [];
  const skipped = [];

  list.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      skipped.push({ index, reason: 'not an object' });
      return;
    }
    const amount = normalizeAmount(item.amount);
    if (amount === null) {
      skipped.push({ index, reason: 'invalid amount' });
      return;
    }
    if (!isValidISODate(item.date)) {
      skipped.push({ index, reason: 'invalid date' });
      return;
    }
    const recordId = typeof item.recordId === 'string' ? item.recordId : '';
    if (!recordId || !validRecordIds.has(recordId)) {
      skipped.push({ index, reason: 'missing parent record' });
      return;
    }

    const now = new Date().toISOString();
    records.push({
      id: resolveRecordId(item.id, seen),
      recordId,
      amount,
      date: item.date,
      note: normalizeNote(item.note),
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : now,
    });
  });

  return { records, skipped };
}

function normalizeCategories(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const deduped = [];

  list.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 32) : '';
    if (!name) return;
    deduped.push({
      id: resolveRecordId(item.id, seen),
      name,
      icon: typeof item.icon === 'string' && item.icon ? item.icon : 'tag',
      color: typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : '#7C8296',
      isDefault: Boolean(item.isDefault),
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : new Date().toISOString(),
    });
  });

  return ensureDefaultCategories(deduped);
}

export function parseImportPayload(text, { expenses: currentExpenses = [], settings: currentSettings = {} } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON. Export a fresh backup and try again.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'That file does not look like an Expense Tracker backup.' };
  }

  const hasAnyShape =
    Array.isArray(parsed.expenses) ||
    Array.isArray(parsed.incomes) ||
    Array.isArray(parsed.income) ||
    Array.isArray(parsed.categories) ||
    Array.isArray(parsed.debts) ||
    Array.isArray(parsed.lendings);

  if (!hasAnyShape) {
    return {
      ok: false,
      error: 'This backup has no expenses, income, or categories. Check the file and try again.',
    };
  }

  if (parsed.app && parsed.app !== BACKUP_APP_ID) {
    return { ok: false, error: 'This backup was made by a different application.' };
  }

  const categories = normalizeCategories(parsed.categories);
  const validCategoryIds = new Set(categories.map((category) => category.id));

  const skippedExpenses = [];
  const expenseSeen = new Set();
  const rawExpenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
  const expenses = [];

  rawExpenses.forEach((item, index) => {
    const { record, reason } = normalizeRecord(item, expenseSeen, { withCategory: true });
    if (!record) {
      skippedExpenses.push({ index, reason });
      return;
    }
    if (!record.categoryId || !validCategoryIds.has(record.categoryId)) {
      record.categoryId = OTHERS_CATEGORY_ID;
    }
    expenses.push(record);
  });

  const skippedIncomes = [];
  const incomeSeen = new Set();
  const rawIncomes = Array.isArray(parsed.incomes)
    ? parsed.incomes
    : Array.isArray(parsed.income)
      ? parsed.income
      : [];
  const incomes = [];

  rawIncomes.forEach((item, index) => {
    const { record, reason } = normalizeRecord(item, incomeSeen);
    if (!record) {
      skippedIncomes.push({ index, reason });
      return;
    }
    incomes.push(record);
  });

  const settings = {
    ...currentSettings,
    ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
  };
  if (!['light', 'dark', 'system'].includes(settings.theme)) settings.theme = 'system';

  const debts = normalizeDebtList(parsed.debts);
  const lendings = normalizeDebtList(parsed.lendings);
  const validDebtIds = new Set(
    [...debts.records, ...lendings.records].map((record) => record.id)
  );
  const payments = normalizePayments(parsed.debtPayments, validDebtIds);

  return {
    ok: true,
    data: {
      expenses,
      incomes,
      categories,
      settings,
      debts: debts.records,
      lendings: lendings.records,
      debtPayments: payments.records,
    },
    counts: {
      expenses: expenses.length,
      incomes: incomes.length,
      categories: categories.length,
      debts: debts.records.length,
      lendings: lendings.records.length,
      debtPayments: payments.records.length,
    },
    skipped: {
      expenses: skippedExpenses.length,
      incomes: skippedIncomes.length,
      debts: debts.skipped.length,
      lendings: lendings.skipped.length,
      debtPayments: payments.skipped.length,
      total:
        skippedExpenses.length +
        skippedIncomes.length +
        debts.skipped.length +
        lendings.skipped.length +
        payments.skipped.length,
    },
    replacedExisting: {
      expenses: Array.isArray(currentExpenses) ? currentExpenses.length : 0,
    },
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
  };
}