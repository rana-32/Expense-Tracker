import { beforeEach, describe, expect, it, vi } from 'vitest';

const DAY = 24 * 60 * 60 * 1000;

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

async function freshStore() {
  vi.resetModules();
  const store = await import('./trackerStore.js');
  store.initializeStore();
  return store;
}

function seedExpense(store, note = 'Lunch', amount = 500) {
  return store.addExpense({ amount, categoryId: 'cat-food', date: '2026-01-01', note });
}

describe('trash - expense & income', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createStorageMock() };
  });

  it('moves a deleted expense to trash and out of the live list', async () => {
    const store = await freshStore();
    const expense = seedExpense(store);

    store.deleteExpense(expense.id);

    expect(store.getState().expenses).toHaveLength(0);
    const { trash } = store.getState();
    expect(trash).toHaveLength(1);
    expect(trash[0].kind).toBe('expense');
    expect(trash[0].record.id).toBe(expense.id);
  });

  it('restores a trashed expense back to the live list', async () => {
    const store = await freshStore();
    const expense = seedExpense(store, 'Groceries');
    store.deleteExpense(expense.id);

    const { trash } = store.getState();
    store.restoreTrashEntry(trash[0].id);

    expect(store.getState().trash).toHaveLength(0);
    const restored = store.getState().expenses;
    expect(restored).toHaveLength(1);
    expect(restored[0].note).toBe('Groceries');
    expect(restored[0].id).toBe(expense.id);
  });

  it('moves a deleted income to trash', async () => {
    const store = await freshStore();
    const income = store.addIncome({ amount: 1000, date: '2026-01-02', note: 'From home' });
    store.deleteIncome(income.id);

    expect(store.getState().incomes).toHaveLength(0);
    expect(store.getState().trash[0].kind).toBe('income');
  });
});

describe('trash - debt cascade', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createStorageMock() };
  });

  it('trashes a debt together with its payments and restores both', async () => {
    const store = await freshStore();
    const debt = store.addDebtRecord('debt', { person: 'Rayhan Bhai', amount: 1350, date: '2026-01-01', note: '' });
    store.addDebtPayment({ recordId: debt.id, amount: 200, date: '2026-01-05', note: '' });
    store.addDebtPayment({ recordId: debt.id, amount: 150, date: '2026-01-06', note: '' });

    const result = store.deleteDebtRecord('debt', debt.id);

    expect(result.removedPayments).toBe(2);
    expect(store.getState().debts).toHaveLength(0);
    expect(store.getState().debtPayments).toHaveLength(0);

    const { trash } = store.getState();
    expect(trash).toHaveLength(1);
    expect(trash[0].kind).toBe('debt');
    expect(trash[0].payments).toHaveLength(2);

    store.restoreTrashEntry(trash[0].id);

    expect(store.getState().debts).toHaveLength(1);
    expect(store.getState().debtPayments).toHaveLength(2);
    expect(store.getState().trash).toHaveLength(0);
    expect(store.getState().debtPayments.every((payment) => payment.recordId === debt.id)).toBe(true);
  });
});

describe('trash - purge & empty', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createStorageMock() };
  });

  it('purges entries older than 10 days on load', async () => {
    const storage = globalThis.window.localStorage;
    const oldDate = new Date(Date.now() - 11 * DAY).toISOString();
    storage.setItem(
      'expenseTracker_trash',
      JSON.stringify([
        {
          id: 'trash-expense-old',
          kind: 'expense',
          deletedAt: oldDate,
          expiresAt: new Date(Date.now() - 1 * DAY).toISOString(),
          record: { id: 'x1', amount: 100, categoryId: 'cat-food', date: '2026-01-01', note: 'old' },
          payments: [],
        },
      ])
    );

    const store = await freshStore();

    expect(store.getState().trash).toHaveLength(0);
  });

  it('keeps only live entries when loading a mix of expired and fresh', async () => {
    const storage = globalThis.window.localStorage;
    const now = Date.now();
    const make = (id, expiresOffset) => ({
      id,
      kind: 'expense',
      deletedAt: new Date(now - DAY).toISOString(),
      expiresAt: new Date(now + expiresOffset).toISOString(),
      record: { id, amount: 100, categoryId: 'cat-food', date: '2026-01-01', note: id },
      payments: [],
    });
    storage.setItem('expenseTracker_trash', JSON.stringify([make('fresh', 5 * DAY), make('expired', -DAY)]));

    const store = await freshStore();

    const { trash } = store.getState();
    expect(trash).toHaveLength(1);
    expect(trash[0].record.id).toBe('fresh');
    // Nothing left to purge on the same load.
    expect(store.purgeExpiredTrash()).toBe(0);
  });

  it('removes a single entry and empties the trash', async () => {
    const store = await freshStore();
    const expense = seedExpense(store);
    const income = store.addIncome({ amount: 100, date: '2026-01-02', note: '' });
    store.deleteExpense(expense.id);
    store.deleteIncome(income.id);
    expect(store.getState().trash).toHaveLength(2);

    store.purgeTrashEntry(store.getState().trash[0].id);
    expect(store.getState().trash).toHaveLength(1);

    store.emptyTrash();
    expect(store.getState().trash).toHaveLength(0);
  });
});

describe('trash - clearAllData', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createStorageMock() };
  });

  it('empties the trash along with everything else', async () => {
    const store = await freshStore();
    const expense = seedExpense(store);
    store.deleteExpense(expense.id);
    expect(store.getState().trash).toHaveLength(1);

    store.clearAllData();
    expect(store.getState().trash).toHaveLength(0);
  });
});
