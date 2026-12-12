import { describe, expect, it } from 'vitest';
import {
  computeTotals,
  categoryTotals,
  highestCategory,
  monthlySeries,
  dailySeries,
  filterExpenses,
  filterIncomes,
  sortRecords,
  paginate,
  recentActivity,
  monthlyComparison,
  countExpensesForCategory,
} from './analytics.js';
import { DEFAULT_CATEGORIES, OTHERS_CATEGORY_ID, ensureDefaultCategories } from './categories.js';

const categories = DEFAULT_CATEGORIES;
const food = 'cat-food';
const rent = 'cat-rent';
const books = 'cat-books';

const expenses = [
  { id: 'e1', amount: 500, categoryId: food, date: '2026-12-12', note: 'Lunch', createdAt: '2026-12-12T05:00:00Z' },
  { id: 'e2', amount: 1500, categoryId: rent, date: '2026-12-01', note: 'Rent', createdAt: '2026-12-01T05:00:00Z' },
  { id: 'e3', amount: 250.5, categoryId: food, date: '2026-11-20', note: 'Snacks', createdAt: '2026-11-20T05:00:00Z' },
  { id: 'e4', amount: 300, categoryId: books, date: '2026-10-05', note: 'Physics book', createdAt: '2026-10-05T05:00:00Z' },
];

const incomes = [
  { id: 'i1', amount: 5000, date: '2026-12-01', note: 'From home', createdAt: '2026-12-01T04:00:00Z' },
  { id: 'i2', amount: 3000, date: '2026-11-01', note: 'From home', createdAt: '2026-11-01T04:00:00Z' },
  { id: 'i3', amount: 2000, date: '2026-10-01', note: '', createdAt: '2026-10-01T04:00:00Z' },
];

describe('computeTotals', () => {
  it('sums received, spent and balance without mixing the two types', () => {
    const totals = computeTotals(expenses, incomes);
    expect(totals.received).toBe(10000);
    expect(totals.spent).toBe(2550.5);
    expect(totals.balance).toBe(7449.5);
    expect(totals.isOverBudget).toBe(false);
  });

  it('reports a negative balance when spending exceeds received', () => {
    const totals = computeTotals(expenses, [{ id: 'i1', amount: 100, date: '2026-12-01' }]);
    expect(totals.balance).toBe(-2450.5);
    expect(totals.isOverBudget).toBe(true);
  });

  it('handles empty and missing records', () => {
    expect(computeTotals([], []).balance).toBe(0);
    expect(computeTotals(undefined, undefined).spent).toBe(0);
  });

  it('ignores invalid amounts rather than producing NaN', () => {
    const totals = computeTotals(
      [{ id: 'x', amount: 'abc', date: '2026-12-12' }, { id: 'y', amount: -50, date: '2026-12-12' }, { id: 'z', amount: 100, date: '2026-12-12' }],
      []
    );
    expect(totals.spent).toBe(100);
    expect(Number.isNaN(totals.spent)).toBe(false);
  });

  it('counts today, week and month buckets', () => {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const totals = computeTotals([{ id: 'a', amount: 700, date: todayStr, categoryId: food }], []);
    expect(totals.todaySpent).toBe(700);
    expect(totals.monthSpent).toBe(700);
    expect(totals.weekSpent).toBe(700);
  });
});

describe('categoryTotals', () => {
  it('groups by category, includes zero rows, and sorts descending', () => {
    const rows = categoryTotals(expenses, categories);
    expect(rows).toHaveLength(categories.length + 0);
    expect(rows[0].name).toBe('Rent / Vara');
    expect(rows[0].total).toBe(1500);
    expect(rows[1].total).toBe(750.5);
    const clothes = rows.find((row) => row.name === 'Clothes');
    expect(clothes.total).toBe(0);
    expect(clothes.percent).toBe(0);
  });

  it('percentages add up to 100', () => {
    const rows = categoryTotals(expenses, categories);
    const total = rows.reduce((sum, row) => sum + row.percent, 0);
    expect(Math.round(total)).toBe(100);
  });

  it('labels unknown categories as Uncategorized and keeps them', () => {
    const rows = categoryTotals(
      [{ id: 'x', amount: 100, categoryId: 'gone-category', date: '2026-12-01' }],
      categories
    );
    const orphan = rows.find((row) => row.id === 'gone-category');
    expect(orphan.name).toBe('Uncategorized');
    expect(orphan.total).toBe(100);
  });

  it('returns null highest category when nothing was spent', () => {
    expect(highestCategory([], categories)).toBeNull();
    expect(highestCategory(expenses, categories).name).toBe('Rent / Vara');
  });

  it('counts expenses per category', () => {
    expect(countExpensesForCategory(expenses, food)).toBe(2);
    expect(countExpensesForCategory(expenses, rent)).toBe(1);
    expect(countExpensesForCategory(expenses, 'nothing')).toBe(0);
  });
});

describe('monthlySeries', () => {
  it('returns a zero-filled window ending at the reference month', () => {
    const series = monthlySeries(expenses, 3, '2026-12-12');
    expect(series.map((row) => row.key)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(series.map((row) => row.total)).toEqual([300, 250.5, 2000]);
    expect(series[2].label).toBe('Dec 2026');
  });

  it('crosses a year boundary correctly', () => {
    const series = monthlySeries([], 3, '2026-01-15');
    expect(series.map((row) => row.key)).toEqual(['2025-11', '2025-12', '2026-01']);
  });
});

describe('dailySeries', () => {
  it('returns one zero-filled bucket per day', () => {
    const series = dailySeries(expenses, 3, '2026-12-12');
    expect(series.map((row) => row.key)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12']);
    expect(series[2].total).toBe(500);
    expect(series[1].total).toBe(0);
  });
});

describe('filterExpenses', () => {
  it('filters by category', () => {
    expect(filterExpenses(expenses, { categoryIds: [food] }, categories)).toHaveLength(2);
  });

  it('filters by date range inclusively', () => {
    const result = filterExpenses(expenses, { from: '2026-11-01', to: '2026-12-01' }, categories);
    expect(result.map((row) => row.id).sort()).toEqual(['e2', 'e3']);
    expect(filterExpenses(expenses, { from: '2026-11-21' }, categories).map((row) => row.id)).toEqual(['e1', 'e2']);
  });

  it('filters by amount range', () => {
    expect(filterExpenses(expenses, { minAmount: '300', maxAmount: '800' }, categories).map((r) => r.id)).toEqual(['e1', 'e4']);
  });

  it('matches notes and category names case-insensitively', () => {
    expect(filterExpenses(expenses, { query: 'LUNCH' }, categories).map((r) => r.id)).toEqual(['e1']);
    expect(filterExpenses(expenses, { query: 'rent' }, categories).map((r) => r.id)).toEqual(['e2']);
  });

  it('returns everything when filters are empty', () => {
    expect(filterExpenses(expenses, {}, categories)).toHaveLength(4);
  });
});

describe('filterIncomes', () => {
  it('filters by query and date', () => {
    expect(filterIncomes(incomes, { query: 'home' })).toHaveLength(2);
    expect(filterIncomes(incomes, { from: '2026-11-01', to: '2026-12-31' })).toHaveLength(2);
  });
});

describe('sortRecords', () => {
  it('sorts by date descending by default', () => {
    expect(sortRecords(expenses).map((row) => row.id)).toEqual(['e1', 'e2', 'e3', 'e4']);
  });

  it('sorts by date ascending', () => {
    expect(sortRecords(expenses, 'date-asc').map((row) => row.id)).toEqual(['e4', 'e3', 'e2', 'e1']);
  });

  it('sorts by amount both ways', () => {
    expect(sortRecords(expenses, 'amount-desc')[0].id).toBe('e2');
    expect(sortRecords(expenses, 'amount-asc')[0].id).toBe('e3');
  });

  it('does not mutate the input array', () => {
    const copy = expenses.slice();
    sortRecords(expenses, 'amount-desc');
    expect(expenses).toEqual(copy);
  });
});

describe('paginate', () => {
  it('slices pages and clamps out-of-range pages', () => {
    const result = paginate([1, 2, 3, 4, 5], 2, 2);
    expect(result.items).toEqual([3, 4]);
    expect(result.totalPages).toBe(3);
    expect(paginate([1, 2, 3], 99, 2).page).toBe(2);
  });

  it('handles an empty list', () => {
    const result = paginate([], 1, 10);
    expect(result.items).toEqual([]);
    expect(result.totalPages).toBe(1);
  });
});

describe('recentActivity', () => {
  it('merges both types newest first with a kind tag', () => {
    const merged = recentActivity(expenses, incomes, 4);
    expect(merged).toHaveLength(4);
    expect(merged[0].kind).toBe('expense');
    expect(merged[0].id).toBe('e1');
    expect(merged.some((row) => row.kind === 'income')).toBe(true);
  });
});

describe('monthlyComparison', () => {
  it('compares the current month with the previous one', () => {
    const result = monthlyComparison(expenses, '2026-12-12');
    expect(result.current).toBe(2000);
    expect(result.previous).toBe(250.5);
    expect(result.delta).toBe(1749.5);
  });

  it('avoids dividing by zero', () => {
    const result = monthlyComparison([], '2026-12-12');
    expect(result.percent).toBe(0);
  });
});

describe('ensureDefaultCategories', () => {
  it('restores all six defaults when given nothing', () => {
    const restored = ensureDefaultCategories([]);
    expect(restored).toHaveLength(6);
    expect(restored.every((category) => category.isDefault)).toBe(true);
    expect(restored.find((category) => category.id === OTHERS_CATEGORY_ID)).toBeTruthy();
  });

  it('keeps custom categories and appends missing defaults', () => {
    const restored = ensureDefaultCategories([
      { id: 'custom-1', name: 'Snacks', icon: 'tag', color: '#123456', isDefault: false },
    ]);
    expect(restored).toHaveLength(7);
    expect(restored.some((category) => category.id === 'custom-1')).toBe(true);
  });

  it('does not duplicate defaults that already exist', () => {
    const once = ensureDefaultCategories([]);
    const twice = ensureDefaultCategories(once);
    expect(twice).toHaveLength(6);
  });
});