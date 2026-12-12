import { describe, expect, it } from 'vitest';
import { buildBackupFilename, buildExportPayload, parseImportPayload } from './backup.js';

const validBackup = {
  app: 'expense-tracker',
  version: 1,
  exportedAt: '2026-12-12T10:00:00.000Z',
  expenses: [
    { id: 'e1', amount: 500, categoryId: 'cat-food', date: '2026-12-12', note: 'Lunch' },
    { id: 'e2', amount: 300, categoryId: 'unknown-cat', date: '2026-12-11', note: '' },
  ],
  incomes: [{ id: 'i1', amount: 5000, date: '2026-12-01', note: 'From home' }],
  categories: [{ id: 'cat-food', name: 'Food', icon: 'utensils', color: '#E8A33D', isDefault: true }],
  settings: { theme: 'dark' },
};

describe('buildExportPayload', () => {
  it('wraps data in a versioned envelope', () => {
    const payload = buildExportPayload({
      expenses: [{ id: 'e1' }],
      incomes: [],
      categories: [],
      settings: { theme: 'light' },
      debts: [{ id: 'd1' }],
      lendings: [{ id: 'l1' }],
      debtPayments: [{ id: 'p1' }],
    });
    expect(payload.app).toBe('expense-tracker');
    expect(payload.version).toBe(2);
    expect(payload.expenses).toHaveLength(1);
    expect(payload.debts).toHaveLength(1);
    expect(payload.lendings).toHaveLength(1);
    expect(payload.debtPayments).toHaveLength(1);
    expect(typeof payload.exportedAt).toBe('string');
  });

  it('defaults missing debt collections to arrays', () => {
    const payload = buildExportPayload({ expenses: [], incomes: [], categories: [], settings: {} });
    expect(payload.debts).toEqual([]);
    expect(payload.lendings).toEqual([]);
    expect(payload.debtPayments).toEqual([]);
  });
});

describe('buildBackupFilename', () => {
  it('includes the export date', () => {
    expect(buildBackupFilename('2026-12-12')).toBe('expense-tracker-backup-2026-12-12.json');
  });
});

describe('parseImportPayload', () => {
  it('rejects invalid JSON with a clear message', () => {
    const result = parseImportPayload('{oops');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not valid JSON/);
  });

  it('rejects JSON that is not an object', () => {
    expect(parseImportPayload('[1,2,3]').ok).toBe(false);
    expect(parseImportPayload('"hello"').ok).toBe(false);
  });

  it('rejects files with no recognisable data', () => {
    const result = parseImportPayload(JSON.stringify({ foo: 'bar' }));
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/no expenses, income, or categories/);
  });

  it('rejects backups from another app', () => {
    const result = parseImportPayload(JSON.stringify({ ...validBackup, app: 'something-else' }));
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/different application/);
  });

  it('imports a valid backup and restores all six default categories', () => {
    const result = parseImportPayload(JSON.stringify(validBackup));
    expect(result.ok).toBe(true);
    expect(result.counts.expenses).toBe(2);
    expect(result.counts.incomes).toBe(1);
    expect(result.data.categories).toHaveLength(6);
    expect(result.data.categories.find((category) => category.id === 'cat-food').name).toBe('Food');
  });

  it('remaps expenses pointing at unknown categories to Others', () => {
    const result = parseImportPayload(JSON.stringify(validBackup));
    const unknown = result.data.expenses.find((expense) => expense.id === 'e2');
    expect(unknown.categoryId).toBe('cat-others');
  });

  it('drops records with bad amounts or dates and reports the count', () => {
    const payload = {
      ...validBackup,
      expenses: [
        { id: 'ok', amount: 100, categoryId: 'cat-food', date: '2026-12-01' },
        { id: 'bad-amount', amount: -5, categoryId: 'cat-food', date: '2026-12-01' },
        { id: 'bad-date', amount: 100, categoryId: 'cat-food', date: '2026-99-99' },
      ],
    };
    const result = parseImportPayload(JSON.stringify(payload));
    expect(result.ok).toBe(true);
    expect(result.counts.expenses).toBe(1);
    expect(result.skipped.expenses).toBe(2);
    expect(result.skipped.total).toBe(2);
  });

  it('fills in missing ids and timestamps', () => {
    const payload = {
      expenses: [{ amount: 100, categoryId: 'cat-food', date: '2026-12-01' }],
      incomes: [],
      categories: [],
    };
    const result = parseImportPayload(JSON.stringify(payload));
    const record = result.data.expenses[0];
    expect(typeof record.id).toBe('string');
    expect(record.id.length).toBeGreaterThan(0);
    expect(typeof record.createdAt).toBe('string');
  });

  it('breaks duplicate ids instead of letting them collide', () => {
    const payload = {
      expenses: [
        { id: 'same', amount: 100, categoryId: 'cat-food', date: '2026-12-01' },
        { id: 'same', amount: 200, categoryId: 'cat-food', date: '2026-12-02' },
      ],
      incomes: [],
      categories: [],
    };
    const result = parseImportPayload(JSON.stringify(payload));
    const ids = result.data.expenses.map((expense) => expense.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('accepts the legacy "income" key', () => {
    const payload = { expenses: [], income: [{ amount: 50, date: '2026-12-01' }], categories: [] };
    const result = parseImportPayload(JSON.stringify(payload));
    expect(result.counts.incomes).toBe(1);
  });

  it('falls back to a valid theme when the file has a bad one', () => {
    const payload = { ...validBackup, settings: { theme: 'rainbow' } };
    const result = parseImportPayload(JSON.stringify(payload));
    expect(result.data.settings.theme).toBe('system');
  });

  it('preserves a valid theme from the backup', () => {
    const result = parseImportPayload(JSON.stringify(validBackup));
    expect(result.data.settings.theme).toBe('dark');
  });
});

describe('debts and lendings in backups', () => {
  const debtBackup = {
    app: 'expense-tracker',
    version: 2,
    expenses: [],
    incomes: [],
    categories: [],
    debts: [
      { id: 'd1', person: 'Karim', amount: 1000, date: '2026-12-01', note: 'Rent help' },
      { id: 'd2', person: '', amount: 500, date: '2026-12-02' },
      { id: 'd3', person: 'Bad', amount: -5, date: '2026-12-03' },
    ],
    lendings: [{ id: 'l1', person: 'Sabbir', amount: 700, date: '2026-12-04' }],
    debtPayments: [
      { id: 'p1', recordId: 'd1', amount: 400, date: '2026-12-05' },
      { id: 'p2', recordId: 'ghost', amount: 100, date: '2026-12-05' },
    ],
  };

  it('restores debt records and drops invalid ones', () => {
    const result = parseImportPayload(JSON.stringify(debtBackup));
    expect(result.ok).toBe(true);
    expect(result.counts.debts).toBe(1);
    expect(result.data.debts[0].person).toBe('Karim');
    expect(result.data.debts[0].amount).toBe(1000);
  });

  it('restores lending records', () => {
    const result = parseImportPayload(JSON.stringify(debtBackup));
    expect(result.counts.lendings).toBe(1);
    expect(result.data.lendings[0].person).toBe('Sabbir');
  });

  it('keeps payments only when their parent record exists', () => {
    const result = parseImportPayload(JSON.stringify(debtBackup));
    expect(result.counts.debtPayments).toBe(1);
    expect(result.data.debtPayments[0].recordId).toBe('d1');
  });

  it('counts every skipped debt record', () => {
    const result = parseImportPayload(JSON.stringify(debtBackup));
    expect(result.skipped.debts).toBe(2);
    expect(result.skipped.debtPayments).toBe(1);
    expect(result.skipped.total).toBe(3);
  });

  it('accepts a backup that only contains debt data', () => {
    const result = parseImportPayload(
      JSON.stringify({ debts: [{ person: 'A', amount: 10, date: '2026-01-01' }] })
    );
    expect(result.ok).toBe(true);
    expect(result.counts.debts).toBe(1);
  });

  it('rejects a backup with no recognised collections', () => {
    const result = parseImportPayload(JSON.stringify({ hello: 'world' }));
    expect(result.ok).toBe(false);
  });

  it('gives colliding debt ids fresh values', () => {
    const payload = {
      debts: [
        { id: 'same', person: 'A', amount: 100, date: '2026-12-01' },
        { id: 'same', person: 'B', amount: 200, date: '2026-12-02' },
      ],
    };
    const result = parseImportPayload(JSON.stringify(payload));
    const ids = result.data.debts.map((record) => record.id);
    expect(new Set(ids).size).toBe(2);
  });
});