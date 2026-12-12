import {
  isThisMonth,
  isThisWeek,
  isToday,
  lastDayISOs,
  lastMonthKeys,
  monthKey,
  monthLabel,
  startOfWeekISO,
  todayISO,
} from './date.js';
import { getCategoryMap, OTHERS_CATEGORY_ID } from './categories.js';

function normalizeAmount(value) {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

export function sumAmounts(records) {
  if (!Array.isArray(records)) return 0;
  const total = records.reduce((accumulator, record) => accumulator + normalizeAmount(record?.amount), 0);
  return Math.round(total * 100) / 100;
}

export function computeTotals(expenses = [], incomes = []) {
  const received = sumAmounts(incomes);
  const spent = sumAmounts(expenses);
  const todaySpent = sumAmounts(expenses.filter((expense) => isToday(expense.date)));
  const weekStart = startOfWeekISO();
  const today = todayISO();
  const weekSpent = sumAmounts(
    expenses.filter((expense) => expense.date >= weekStart && expense.date <= today)
  );
  const monthSpent = sumAmounts(expenses.filter((expense) => isThisMonth(expense.date)));
  const expenseCount = expenses.length;
  const incomeCount = incomes.length;

  return {
    received,
    spent,
    balance: Math.round((received - spent) * 100) / 100,
    todaySpent,
    weekSpent,
    monthSpent,
    expenseCount,
    incomeCount,
    isOverBudget: spent > received,
  };
}

export function categoryTotals(expenses = [], categories = []) {
  const map = getCategoryMap(categories);
  const buckets = new Map();

  categories.forEach((category) => {
    buckets.set(category.id, { total: 0, count: 0 });
  });

  expenses.forEach((expense) => {
    const amount = normalizeAmount(expense.amount);
    const key = expense.categoryId;
    if (!buckets.has(key)) {
      buckets.set(key, { total: 0, count: 0 });
    }
    const bucket = buckets.get(key);
    bucket.total += amount;
    bucket.count += 1;
  });

  const grandTotal = sumAmounts(expenses);

  const rows = Array.from(buckets.entries()).map(([id, bucket]) => {
    const category = map.get(id);
    const total = Math.round(bucket.total * 100) / 100;
    return {
      id,
      name: category?.name || 'Uncategorized',
      color: category?.color || '#7C8296',
      icon: category?.icon || 'ellipsis',
      isDefault: Boolean(category?.isDefault),
      total,
      count: bucket.count,
      percent: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
    };
  });

  rows.sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return a.name.localeCompare(b.name);
  });

  return rows;
}

export function highestCategory(expenses = [], categories = []) {
  const rows = categoryTotals(expenses, categories).filter((row) => row.total > 0);
  return rows[0] || null;
}

export function uniqueCategoriesInUse(expenses = []) {
  const counts = new Map();
  expenses.forEach((expense) => {
    counts.set(expense.categoryId, (counts.get(expense.categoryId) || 0) + 1);
  });
  return counts;
}

export function countExpensesForCategory(expenses = [], categoryId) {
  return expenses.reduce(
    (count, expense) => (expense.categoryId === categoryId ? count + 1 : count),
    0
  );
}

export function monthlySeries(expenses = [], monthCount = 6, reference = todayISO()) {
  const keys = lastMonthKeys(monthCount, reference);
  const totals = new Map(keys.map((key) => [key, 0]));
  const counts = new Map(keys.map((key) => [key, 0]));

  expenses.forEach((expense) => {
    const key = monthKey(expense.date);
    if (!totals.has(key)) return;
    totals.set(key, totals.get(key) + normalizeAmount(expense.amount));
    counts.set(key, counts.get(key) + 1);
  });

  return keys.map((key) => ({
    key,
    label: monthLabel(key, { withYear: true }),
    shortLabel: monthLabel(key, { withYear: false }),
    total: Math.round(totals.get(key) * 100) / 100,
    count: counts.get(key),
  }));
}

export function dailySeries(expenses = [], dayCount = 30, reference = todayISO()) {
  const days = lastDayISOs(dayCount, reference);
  const totals = new Map(days.map((day) => [day, 0]));
  const counts = new Map(days.map((day) => [day, 0]));

  expenses.forEach((expense) => {
    if (!totals.has(expense.date)) return;
    totals.set(expense.date, totals.get(expense.date) + normalizeAmount(expense.amount));
    counts.set(expense.date, counts.get(expense.date) + 1);
  });

  return days.map((day) => ({
    key: day,
    label: day.slice(8, 10),
    total: Math.round(totals.get(day) * 100) / 100,
    count: counts.get(day),
  }));
}

export function monthlyComparison(expenses = [], reference = todayISO()) {
  const series = monthlySeries(expenses, 2, reference);
  const previous = series[0]?.total || 0;
  const current = series[1]?.total || 0;
  const delta = current - previous;
  const percent = previous > 0 ? (delta / previous) * 100 : current > 0 ? 100 : 0;
  return { current, previous, delta: Math.round(delta * 100) / 100, percent };
}

export function filterExpenses(expenses = [], filters = {}, categories = []) {
  const {
    query = '',
    categoryIds = [],
    from = '',
    to = '',
    minAmount = '',
    maxAmount = '',
  } = filters;

  const categoryMap = getCategoryMap(categories);
  const needle = String(query || '').trim().toLowerCase();
  const min = minAmount === '' || minAmount === null ? null : Number(minAmount);
  const max = maxAmount === '' || maxAmount === null ? null : Number(maxAmount);
  const hasCategoryFilter = Array.isArray(categoryIds) && categoryIds.length > 0;

  return expenses.filter((expense) => {
    if (hasCategoryFilter && !categoryIds.includes(expense.categoryId)) return false;
    if (from && expense.date < from) return false;
    if (to && expense.date > to) return false;

    const amount = normalizeAmount(expense.amount);
    if (min !== null && Number.isFinite(min) && amount < min) return false;
    if (max !== null && Number.isFinite(max) && amount > max) return false;

    if (needle) {
      const note = String(expense.note || '').toLowerCase();
      const categoryName = String(categoryMap.get(expense.categoryId)?.name || '').toLowerCase();
      if (!note.includes(needle) && !categoryName.includes(needle)) return false;
    }

    return true;
  });
}

export function filterIncomes(incomes = [], filters = {}) {
  const { query = '', from = '', to = '', minAmount = '', maxAmount = '' } = filters;
  const needle = String(query || '').trim().toLowerCase();
  const min = minAmount === '' || minAmount === null ? null : Number(minAmount);
  const max = maxAmount === '' || maxAmount === null ? null : Number(maxAmount);

  return incomes.filter((income) => {
    if (from && income.date < from) return false;
    if (to && income.date > to) return false;

    const amount = normalizeAmount(income.amount);
    if (min !== null && Number.isFinite(min) && amount < min) return false;
    if (max !== null && Number.isFinite(max) && amount > max) return false;

    if (needle) {
      const note = String(income.note || '').toLowerCase();
      if (!note.includes(needle)) return false;
    }

    return true;
  });
}

const SORTERS = {
  'date-desc': (a, b) => compareDate(b, a),
  'date-asc': (a, b) => compareDate(a, b),
  'amount-desc': (a, b) => normalizeAmount(b.amount) - normalizeAmount(a.amount) || compareDate(b, a),
  'amount-asc': (a, b) => normalizeAmount(a.amount) - normalizeAmount(b.amount) || compareDate(b, a),
};

function compareDate(a, b) {
  if (a.date === b.date) {
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  }
  return String(a.date).localeCompare(String(b.date));
}

export function sortRecords(records = [], sort = 'date-desc') {
  const sorter = SORTERS[sort] || SORTERS['date-desc'];
  return records.slice().sort(sorter);
}

export function paginate(items = [], page = 1, pageSize = 10) {
  const total = items.length;
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: pageSize > 0 ? items.slice(start, start + pageSize) : items,
    page: safePage,
    totalPages,
    total,
    start,
    end: Math.min(start + pageSize, total),
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

export function recentActivity(expenses = [], incomes = [], limit = 8) {
  const merged = [
    ...expenses.map((expense) => ({ ...expense, kind: 'expense' })),
    ...incomes.map((income) => ({ ...income, kind: 'income' })),
  ];

  merged.sort((a, b) => {
    if (a.date !== b.date) return String(b.date).localeCompare(String(a.date));
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  return limit > 0 ? merged.slice(0, limit) : merged;
}

export function sanitizeAmountInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : 0;
  const cleaned = String(raw ?? '')
    .replace(/[\s,৳]/g, '')
    .replace(/[^\d.]/g, '');
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

export function categoryUsageBreakdown(expenses = [], categories = []) {
  const counts = uniqueCategoriesInUse(expenses);
  return categories.map((category) => ({
    ...category,
    usageCount: counts.get(category.id) || 0,
  }));
}

export { OTHERS_CATEGORY_ID };