import { describe, expect, it } from 'vitest';
import {
  computeDebtTotals,
  filterDebtRows,
  groupByPerson,
  KINDS,
  PAYMENT_STATUS,
  paidTotal,
  pendingPayments,
  personHistory,
  recentDebtActivity,
  round2,
  sortDebtRows,
  statusFor,
  summarizeRecord,
  summarizeRecords,
} from './debt.js';

function debt(id, person, amount, date = '2026-01-01') {
  return { id, person, amount, date, note: '', createdAt: `${date}T00:00:00Z`, updatedAt: `${date}T00:00:00Z` };
}

function payment(id, recordId, amount, date = '2026-01-05') {
  return { id, recordId, amount, date, note: '', createdAt: `${date}T00:00:00Z`, updatedAt: `${date}T00:00:00Z` };
}

describe('statusFor', () => {
  it('is pending with no payments', () => {
    expect(statusFor(1000, 0)).toBe(PAYMENT_STATUS.pending);
  });

  it('is partially paid between zero and the total', () => {
    expect(statusFor(1000, 400)).toBe(PAYMENT_STATUS.partial);
  });

  it('is paid at and beyond the total', () => {
    expect(statusFor(1000, 1000)).toBe(PAYMENT_STATUS.paid);
    expect(statusFor(1000, 1500)).toBe(PAYMENT_STATUS.paid);
  });

  it('treats floating point sums as fully paid', () => {
    expect(statusFor(0.3, 0.1 + 0.2)).toBe(PAYMENT_STATUS.paid);
  });
});

describe('summarizeRecord', () => {
  it('computes remaining and progress from payments', () => {
    const row = summarizeRecord(debt('d1', 'Karim', 1000), [
      payment('p1', 'd1', 250),
      payment('p2', 'd1', 250, '2026-01-06'),
    ]);
    expect(row.amount).toBe(1000);
    expect(row.paid).toBe(500);
    expect(row.remaining).toBe(500);
    expect(row.status).toBe(PAYMENT_STATUS.partial);
    expect(row.progressPercent).toBe(50);
    expect(row.paymentCount).toBe(2);
    expect(row.lastPaymentDate).toBe('2026-01-06');
  });

  it('never reports a negative remaining balance', () => {
    const row = summarizeRecord(debt('d1', 'Karim', 500), [payment('p1', 'd1', 900)]);
    expect(row.remaining).toBe(0);
    expect(row.paid).toBe(500);
    expect(row.status).toBe(PAYMENT_STATUS.paid);
  });

  it('sorts payments chronologically in the row', () => {
    const row = summarizeRecord(debt('d1', 'A', 1000), [
      payment('p2', 'd1', 100, '2026-03-01'),
      payment('p1', 'd1', 100, '2026-02-01'),
    ]);
    expect(row.payments.map((p) => p.date)).toEqual(['2026-02-01', '2026-03-01']);
  });
});

describe('paidTotal', () => {
  it('ignores invalid amounts', () => {
    expect(paidTotal([{ amount: 100 }, { amount: -50 }, { amount: 'abc' }, { amount: 0 }])).toBe(100);
  });

  it('rounds to two decimals', () => {
    expect(paidTotal([{ amount: 0.1 }, { amount: 0.2 }])).toBe(0.3);
  });
});

describe('computeDebtTotals', () => {
  const debts = [debt('d1', 'Karim', 1000), debt('d2', 'Rahim', 500, '2026-01-02')];
  const lendings = [debt('l1', 'Sabbir', 700, '2026-01-03')];

  it('separates borrowed from lent totals', () => {
    const totals = computeDebtTotals(debts, lendings, []);
    expect(totals.borrowedTotal).toBe(1500);
    expect(totals.lentTotal).toBe(700);
    expect(totals.repaid).toBe(0);
    expect(totals.receivedBack).toBe(0);
    expect(totals.oweOutstanding).toBe(1500);
    expect(totals.owedToMeOutstanding).toBe(700);
  });

  it('tracks repayments separately from receipts', () => {
    const totals = computeDebtTotals(debts, lendings, [
      payment('p1', 'd1', 400),
      payment('p2', 'l1', 200),
    ]);
    expect(totals.repaid).toBe(400);
    expect(totals.receivedBack).toBe(200);
    expect(totals.oweOutstanding).toBe(1100);
    expect(totals.owedToMeOutstanding).toBe(500);
    expect(totals.netPosition).toBe(-600);
  });

  it('counts only unsettled records as pending', () => {
    const totals = computeDebtTotals(debts, lendings, [
      payment('p1', 'd1', 1000),
      payment('p2', 'l1', 700),
    ]);
    expect(totals.pendingDebtCount).toBe(1);
    expect(totals.pendingLendingCount).toBe(0);
  });

  it('ignores payments belonging to another record', () => {
    const totals = computeDebtTotals(debts, [], [payment('p1', 'nope', 900)]);
    expect(totals.repaid).toBe(0);
    expect(totals.oweOutstanding).toBe(1500);
  });
});

describe('groupByPerson', () => {
  it('merges multiple records for the same person case-insensitively', () => {
    const rows = summarizeRecords(
      [debt('d1', 'Karim', 1000), debt('d2', 'karim', 500, '2026-01-02')],
      []
    );
    const groups = groupByPerson(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0].records).toHaveLength(2);
    expect(groups[0].originalTotal).toBe(1500);
    expect(groups[0].remaining).toBe(1500);
  });

  it('sorts people by outstanding amount', () => {
    const rows = summarizeRecords(
      [debt('d1', 'Small', 100), debt('d2', 'Big', 900)],
      []
    );
    expect(groupByPerson(rows).map((g) => g.person)).toEqual(['Big', 'Small']);
  });

  it('reports paid totals per person', () => {
    const rows = summarizeRecords(
      [debt('d1', 'Karim', 1000), debt('d2', 'Karim', 500, '2026-01-02')],
      [payment('p1', 'd1', 1000)]
    );
    const group = groupByPerson(rows)[0];
    expect(group.paidTotal).toBe(1000);
    expect(group.remaining).toBe(500);
    expect(group.pendingCount).toBe(1);
  });
});

describe('filterDebtRows', () => {
  const rows = summarizeRecords(
    [
      { ...debt('d1', 'Karim Ahmed', 1000, '2026-01-01'), note: 'lunch' },
      debt('d2', 'Rahim', 200, '2026-02-01'),
    ],
    [payment('p1', 'd2', 200, '2026-02-02')]
  );

  it('filters by person name', () => {
    expect(filterDebtRows(rows, { query: 'karim' }).map((r) => r.id)).toEqual(['d1']);
  });

  it('filters by note text', () => {
    expect(filterDebtRows(rows, { query: 'lunch' }).map((r) => r.id)).toEqual(['d1']);
  });

  it('filters by status', () => {
    expect(filterDebtRows(rows, { status: PAYMENT_STATUS.paid }).map((r) => r.id)).toEqual(['d2']);
    expect(filterDebtRows(rows, { status: PAYMENT_STATUS.pending }).map((r) => r.id)).toEqual(['d1']);
  });

  it('filters by date range', () => {
    expect(filterDebtRows(rows, { from: '2026-01-15' }).map((r) => r.id)).toEqual(['d2']);
    expect(filterDebtRows(rows, { to: '2026-01-15' }).map((r) => r.id)).toEqual(['d1']);
  });

  it('returns everything for empty filters', () => {
    expect(filterDebtRows(rows, {})).toHaveLength(2);
  });
});

describe('sortDebtRows', () => {
  const rows = summarizeRecords(
    [
      debt('d1', 'A', 1000, '2026-01-01'),
      debt('d2', 'B', 500, '2026-03-01'),
      debt('d3', 'C', 750, '2026-02-01'),
    ],
    [payment('p1', 'd1', 900)]
  );

  it('sorts by highest outstanding', () => {
    const sorted = sortDebtRows(rows, 'outstanding-desc');
    expect(sorted.map((r) => r.id)).toEqual(['d3', 'd2', 'd1']);
  });

  it('sorts by newest and oldest', () => {
    expect(sortDebtRows(rows, 'date-desc').map((r) => r.id)).toEqual(['d2', 'd3', 'd1']);
    expect(sortDebtRows(rows, 'date-asc').map((r) => r.id)).toEqual(['d1', 'd3', 'd2']);
  });

  it('sorts by amount', () => {
    expect(sortDebtRows(rows, 'amount-desc').map((r) => r.id)).toEqual(['d1', 'd3', 'd2']);
    expect(sortDebtRows(rows, 'amount-asc').map((r) => r.id)).toEqual(['d2', 'd3', 'd1']);
  });
});

describe('pendingPayments', () => {
  it('returns only unsettled records, largest first', () => {
    const debts = [debt('d1', 'A', 1000), debt('d2', 'B', 400)];
    const lendings = [debt('l1', 'C', 700)];
    const rows = pendingPayments(debts, lendings, [payment('p1', 'd2', 400)]);
    expect(rows.map((r) => r.id)).toEqual(['d1', 'l1']);
    expect(rows[0].kind).toBe(KINDS.debt);
    expect(rows[1].kind).toBe(KINDS.lending);
  });

  it('honours the limit', () => {
    const debts = [debt('d1', 'A', 1000), debt('d2', 'B', 900), debt('d3', 'C', 800)];
    expect(pendingPayments(debts, [], [], 2)).toHaveLength(2);
  });
});

describe('recentDebtActivity', () => {
  it('mixes record creation and payments newest first', () => {
    const debts = [debt('d1', 'A', 1000, '2026-01-01')];
    const lendings = [debt('l1', 'B', 500, '2026-01-02')];
    const entries = recentDebtActivity(debts, lendings, [payment('p1', 'd1', 200, '2026-01-03')], 10);
    expect(entries[0].type).toBe('payment');
    expect(entries[0].date).toBe('2026-01-03');
    expect(entries.map((e) => e.type)).toEqual(['payment', 'record', 'record']);
  });

  it('drops payments whose record no longer exists', () => {
    const entries = recentDebtActivity([], [], [payment('p1', 'ghost', 200)], 10);
    expect(entries).toHaveLength(0);
  });
});

describe('personHistory', () => {
  it('includes the original record and every payment', () => {
    const debts = [debt('d1', 'A', 1000, '2026-01-01')];
    const history = personHistory(debts, [
      payment('p1', 'd1', 200, '2026-02-01'),
      payment('p2', 'd1', 300, '2026-03-01'),
    ]);
    expect(history).toHaveLength(3);
    expect(history[0].type).toBe('payment');
    expect(history[0].date).toBe('2026-03-01');
    expect(history[2].type).toBe('record');
  });
});

describe('round2', () => {
  it('rounds float noise to two decimals', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(NaN)).toBe(0);
  });

  it('matches the rounding used elsewhere in the app', () => {
    // validateAmount rejects more than 2 decimals, so inputs never reach here
    // with a third digit; this only needs to stay consistent with storage.
    expect(round2(1234.567)).toBe(1234.57);
  });
});