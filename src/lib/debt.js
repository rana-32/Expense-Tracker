import { isValidISODate } from './date.js';

export const KINDS = {
  debt: 'debt',
  lending: 'lending',
};

export const KIND_LABELS = {
  debt: {
    noun: 'debt',
    plural: 'debts',
    personLabel: 'Lender',
    amountLabel: 'Borrowed',
    paidLabel: 'Repaid',
    remainingLabel: 'Remaining debt',
    actionLabel: 'Record repayment',
    tabLabel: 'I Owe Others',
    description: 'Money you borrowed and still need to pay back.',
  },
  lending: {
    noun: 'lending',
    plural: 'lendings',
    personLabel: 'Borrower',
    amountLabel: 'Lent',
    paidLabel: 'Received back',
    remainingLabel: 'Remaining receivable',
    actionLabel: 'Record payment',
    tabLabel: 'Others Owe Me',
    description: 'Money you lent out and still expect back.',
  },
};

export const PAYMENT_STATUS = {
  pending: 'pending',
  partial: 'partial',
  paid: 'paid',
};

export const STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  partial: { label: 'Partially paid', tone: 'primary' },
  paid: { label: 'Paid', tone: 'success' },
};

const EPSILON = 0.005;

export function round2(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100) / 100;
}

export function clampAmount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return round2(numeric);
}

export function statusFor(amount, paid) {
  const total = round2(amount);
  const settled = round2(paid);
  if (total <= 0) return PAYMENT_STATUS.paid;
  if (settled >= total - EPSILON) return PAYMENT_STATUS.paid;
  if (settled > EPSILON) return PAYMENT_STATUS.partial;
  return PAYMENT_STATUS.pending;
}

export function isStatus(value) {
  return value === PAYMENT_STATUS.pending || value === PAYMENT_STATUS.partial || value === PAYMENT_STATUS.paid;
}

export function indexPayments(payments = []) {
  const map = new Map();
  (Array.isArray(payments) ? payments : []).forEach((payment) => {
    if (!payment || typeof payment !== 'object') return;
    if (!payment.recordId) return;
    if (!map.has(payment.recordId)) map.set(payment.recordId, []);
    map.get(payment.recordId).push(payment);
  });
  return map;
}

export function sortPayments(payments = []) {
  return payments.slice().sort((a, b) => {
    if (a.date !== b.date) return String(a.date).localeCompare(String(b.date));
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });
}

export function paidTotal(payments = []) {
  return round2(
    (Array.isArray(payments) ? payments : []).reduce(
      (total, payment) => total + clampAmount(payment?.amount),
      0
    )
  );
}

export function summarizeRecord(record, paymentsForRecord = []) {
  const amount = clampAmount(record?.amount);
  const paid = paidTotal(paymentsForRecord);
  const settledPaid = Math.min(amount, paid);
  const remaining = Math.max(0, round2(amount - settledPaid));
  const ordered = sortPayments(paymentsForRecord);
  const lastPayment = ordered[ordered.length - 1] || null;

  return {
    ...record,
    amount,
    paid: settledPaid,
    remaining,
    status: statusFor(amount, settledPaid),
    progressPercent: amount > 0 ? Math.min(100, (settledPaid / amount) * 100) : 0,
    paymentCount: ordered.length,
    lastPaymentDate: lastPayment?.date || null,
    payments: ordered,
  };
}

export function summarizeRecords(records = [], payments = []) {
  const index = indexPayments(payments);
  return (Array.isArray(records) ? records : []).map((record) =>
    summarizeRecord(record, index.get(record.id) || [])
  );
}

export function computeDebtTotals(debts = [], lendings = [], payments = []) {
  const debtRows = summarizeRecords(debts, payments);
  const lendingRows = summarizeRecords(lendings, payments);

  const borrowedTotal = round2(debtRows.reduce((total, row) => total + row.amount, 0));
  const lentTotal = round2(lendingRows.reduce((total, row) => total + row.amount, 0));
  const repaid = round2(debtRows.reduce((total, row) => total + row.paid, 0));
  const receivedBack = round2(lendingRows.reduce((total, row) => total + row.paid, 0));
  const oweOutstanding = round2(debtRows.reduce((total, row) => total + row.remaining, 0));
  const owedToMeOutstanding = round2(lendingRows.reduce((total, row) => total + row.remaining, 0));

  const pendingDebtCount = debtRows.filter((row) => row.status !== PAYMENT_STATUS.paid).length;
  const pendingLendingCount = lendingRows.filter((row) => row.status !== PAYMENT_STATUS.paid).length;

  return {
    borrowedTotal,
    lentTotal,
    repaid,
    receivedBack,
    oweOutstanding,
    owedToMeOutstanding,
    netPosition: round2(owedToMeOutstanding - oweOutstanding),
    pendingDebtCount,
    pendingLendingCount,
    debtCount: debtRows.length,
    lendingCount: lendingRows.length,
    debtRows,
    lendingRows,
  };
}

function personKey(name) {
  return String(name || '').trim().toLowerCase();
}

export function groupByPerson(rows = []) {
  const groups = new Map();

  rows.forEach((row) => {
    const key = personKey(row.person);
    if (!key) return;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        person: String(row.person).trim(),
        records: [],
        originalTotal: 0,
        paidTotal: 0,
        remaining: 0,
        pendingCount: 0,
      });
    }
    const group = groups.get(key);
    group.records.push(row);
    group.originalTotal = round2(group.originalTotal + row.amount);
    group.paidTotal = round2(group.paidTotal + row.paid);
    group.remaining = round2(group.remaining + row.remaining);
    if (row.status !== PAYMENT_STATUS.paid) group.pendingCount += 1;
  });

  return Array.from(groups.values()).sort((a, b) => {
    if (b.remaining !== a.remaining) return b.remaining - a.remaining;
    return a.person.localeCompare(b.person);
  });
}

export const DEBT_SORT_OPTIONS = [
  { value: 'outstanding-desc', label: 'Highest remaining' },
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
];

function compareDate(a, b) {
  if (a.date === b.date) return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  return String(a.date).localeCompare(String(b.date));
}

const SORTERS = {
  'outstanding-desc': (a, b) => b.remaining - a.remaining || compareDate(b, a),
  'date-desc': (a, b) => compareDate(b, a),
  'date-asc': (a, b) => compareDate(a, b),
  'amount-desc': (a, b) => b.amount - a.amount || compareDate(b, a),
  'amount-asc': (a, b) => a.amount - b.amount || compareDate(b, a),
};

export function sortDebtRows(rows = [], sort = 'outstanding-desc') {
  const sorter = SORTERS[sort] || SORTERS['outstanding-desc'];
  return rows.slice().sort(sorter);
}

export function filterDebtRows(rows = [], filters = {}) {
  const { query = '', status = 'all', from = '', to = '' } = filters;
  const needle = String(query || '').trim().toLowerCase();

  return rows.filter((row) => {
    if (status !== 'all' && row.status !== status) return false;
    if (from && row.date < from) return false;
    if (to && row.date > to) return false;
    if (needle) {
      const person = String(row.person || '').toLowerCase();
      const note = String(row.note || '').toLowerCase();
      if (!person.includes(needle) && !note.includes(needle)) return false;
    }
    return true;
  });
}

export function recentDebtActivity(debts = [], lendings = [], payments = [], limit = 6) {
  const recordIndex = new Map();
  summarizeRecords(debts, payments).forEach((row) => recordIndex.set(row.id, { ...row, kind: KINDS.debt }));
  summarizeRecords(lendings, payments).forEach((row) => recordIndex.set(row.id, { ...row, kind: KINDS.lending }));

  const entries = [];

  (Array.isArray(debts) ? debts : []).forEach((record) => {
    entries.push({ type: 'record', kind: KINDS.debt, date: record.date, createdAt: record.createdAt, record });
  });
  (Array.isArray(lendings) ? lendings : []).forEach((record) => {
    entries.push({ type: 'record', kind: KINDS.lending, date: record.date, createdAt: record.createdAt, record });
  });
  (Array.isArray(payments) ? payments : []).forEach((payment) => {
    const record = recordIndex.get(payment.recordId);
    if (!record) return;
    entries.push({
      type: 'payment',
      kind: record.kind,
      date: payment.date,
      createdAt: payment.createdAt,
      payment,
      record,
    });
  });

  entries.sort((a, b) => {
    if (a.date !== b.date) return String(b.date).localeCompare(String(a.date));
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  return limit > 0 ? entries.slice(0, limit) : entries;
}

export function pendingPayments(debts = [], lendings = [], payments = [], limit = 5) {
  const rows = [
    ...summarizeRecords(debts, payments).map((row) => ({ ...row, kind: KINDS.debt })),
    ...summarizeRecords(lendings, payments).map((row) => ({ ...row, kind: KINDS.lending })),
  ]
    .filter((row) => row.remaining > 0)
    .sort((a, b) => b.remaining - a.remaining);

  return limit > 0 ? rows.slice(0, limit) : rows;
}

export function maxPaymentFor(record, payments = []) {
  const summary = summarizeRecord(record, payments);
  return summary.remaining;
}

export function personHistory(records = [], payments = []) {
  const index = indexPayments(payments);
  const entries = [];

  records.forEach((record) => {
    entries.push({
      id: `record-${record.id}`,
      type: 'record',
      date: record.date,
      createdAt: record.createdAt,
      amount: record.amount,
      note: record.note || '',
      recordId: record.id,
    });
    sortPayments(index.get(record.id) || []).forEach((payment) => {
      entries.push({
        id: `payment-${payment.id}`,
        type: 'payment',
        date: payment.date,
        createdAt: payment.createdAt,
        amount: payment.amount,
        note: payment.note || '',
        recordId: record.id,
      });
    });
  });

  return entries.sort((a, b) => {
    if (a.date !== b.date) return String(b.date).localeCompare(String(a.date));
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}

export function isValidPaymentDate(value) {
  return isValidISODate(value);
}