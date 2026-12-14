import { formatCurrency } from './format.js';
import { toDisplayDate } from './date.js';

export const TRASH_RETENTION_DAYS = 10;

export const TRASH_KINDS = ['expense', 'income', 'debt', 'lending'];

export const TRASH_KIND_LABELS = {
  expense: 'Expense',
  income: 'Money received',
  debt: 'I owe',
  lending: 'Owed to me',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toMillis(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function isTrashKind(kind) {
  return TRASH_KINDS.includes(kind);
}

export function makeTrashEntry({ kind, record, payments = [], now = Date.now() }) {
  return {
    id: `trash-${kind}-${record?.id || now}-${now}`,
    kind,
    deletedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TRASH_RETENTION_DAYS * DAY_MS).toISOString(),
    record,
    payments: kind === 'debt' || kind === 'lending' ? payments : [],
  };
}

export function isExpired(entry, now = Date.now()) {
  const expiresAt = toMillis(entry?.expiresAt, null);
  if (expiresAt === null) return false;
  return now >= expiresAt;
}

export function purgeExpired(entries, now = Date.now()) {
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => !isExpired(entry, now));
}

export function daysRemaining(entry, now = Date.now()) {
  const expiresAt = toMillis(entry?.expiresAt, null);
  if (expiresAt === null) return TRASH_RETENTION_DAYS;
  const msLeft = expiresAt - now;
  if (msLeft <= 0) return 0;
  return Math.ceil(msLeft / DAY_MS);
}

export function trashEntryTitle(entry) {
  const record = entry?.record || {};
  if (entry?.kind === 'debt' || entry?.kind === 'lending') {
    return record.person || TRASH_KIND_LABELS[entry.kind];
  }
  return record.note || TRASH_KIND_LABELS[entry?.kind] || 'Record';
}

export function trashEntryDetail(entry) {
  const record = entry?.record || {};
  const parts = [TRASH_KIND_LABELS[entry?.kind] || 'Record'];
  if (record.date) parts.push(toDisplayDate(record.date));
  if ((entry?.kind === 'debt' || entry?.kind === 'lending') && Array.isArray(entry.payments) && entry.payments.length > 0) {
    parts.push(`${entry.payments.length} ${entry.payments.length === 1 ? 'payment' : 'payments'}`);
  }
  return parts.join(' · ');
}

export function trashEntryAmount(entry) {
  return formatCurrency(Number(entry?.record?.amount) || 0);
}
