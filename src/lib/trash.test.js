import { describe, expect, it } from 'vitest';
import {
  daysRemaining,
  isExpired,
  isTrashKind,
  makeTrashEntry,
  purgeExpired,
  TRASH_RETENTION_DAYS,
  trashEntryTitle,
} from './trash.js';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-01-01T00:00:00.000Z');

function expense(id = 'e1', amount = 500, note = 'Lunch') {
  return {
    id,
    amount,
    categoryId: 'cat-food',
    date: '2026-01-01',
    note,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('makeTrashEntry', () => {
  it('stamps deletedAt now and expiresAt 10 days later', () => {
    const entry = makeTrashEntry({ kind: 'expense', record: expense(), now: T0 });
    expect(entry.kind).toBe('expense');
    expect(entry.deletedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(entry.expiresAt).toBe(new Date(T0 + TRASH_RETENTION_DAYS * DAY).toISOString());
  });

  it('keeps payments only for debt-like kinds', () => {
    const pay = [{ id: 'p1', recordId: 'd1', amount: 100, date: '2026-01-02' }];
    const debtEntry = makeTrashEntry({ kind: 'debt', record: { id: 'd1', person: 'Ali', amount: 300, date: '2026-01-01' }, payments: pay, now: T0 });
    expect(debtEntry.payments).toHaveLength(1);
    const expenseEntry = makeTrashEntry({ kind: 'expense', record: expense(), payments: pay, now: T0 });
    expect(expenseEntry.payments).toEqual([]);
  });
});

describe('isExpired / purgeExpired', () => {
  it('is not expired before the deadline and expired at/after it', () => {
    const entry = makeTrashEntry({ kind: 'expense', record: expense(), now: T0 });
    expect(isExpired(entry, T0 + 9 * DAY)).toBe(false);
    expect(isExpired(entry, Date.parse(entry.expiresAt))).toBe(true);
    expect(isExpired(entry, T0 + 11 * DAY)).toBe(true);
  });

  it('drops only expired entries', () => {
    const fresh = makeTrashEntry({ kind: 'expense', record: expense('e1'), now: T0 });
    const old = makeTrashEntry({ kind: 'expense', record: expense('e2'), now: T0 - 11 * DAY });
    const kept = purgeExpired([fresh, old], T0);
    expect(kept.map((entry) => entry.record.id)).toEqual(['e1']);
  });
});

describe('daysRemaining', () => {
  it('is 10 at creation, 1 at day 9, and 0 once expired', () => {
    const entry = makeTrashEntry({ kind: 'expense', record: expense(), now: T0 });
    expect(daysRemaining(entry, T0)).toBe(10);
    expect(daysRemaining(entry, T0 + 9 * DAY)).toBe(1);
    expect(daysRemaining(entry, T0 + 10 * DAY)).toBe(0);
    expect(daysRemaining(entry, T0 + 20 * DAY)).toBe(0);
  });
});

describe('helpers', () => {
  it('validates trash kinds', () => {
    expect(isTrashKind('expense')).toBe(true);
    expect(isTrashKind('income')).toBe(true);
    expect(isTrashKind('debt')).toBe(true);
    expect(isTrashKind('lending')).toBe(true);
    expect(isTrashKind('category')).toBe(false);
  });

  it('titles a debt entry by person', () => {
    const entry = makeTrashEntry({ kind: 'debt', record: { id: 'd1', person: 'Rayhan Bhai', amount: 100, date: '2026-01-01' }, now: T0 });
    expect(trashEntryTitle(entry)).toBe('Rayhan Bhai');
  });
});
