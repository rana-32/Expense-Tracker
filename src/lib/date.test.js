import { describe, expect, it } from 'vitest';
import {
  addMonthsToKey,
  addDaysToISO,
  daysInMonth,
  isValidISODate,
  isWithin,
  lastMonthKeys,
  monthKey,
  monthLabel,
  parseISODate,
  startOfWeekISO,
  toDisplayDate,
  toISODate,
} from './date.js';

describe('isValidISODate', () => {
  it('accepts real dates', () => {
    expect(isValidISODate('2026-12-12')).toBe(true);
    expect(isValidISODate('2024-02-29')).toBe(true);
  });

  it('rejects malformed and impossible dates', () => {
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2025-02-29')).toBe(false);
    expect(isValidISODate('12/12/2026')).toBe(false);
    expect(isValidISODate('')).toBe(false);
    expect(isValidISODate(null)).toBe(false);
  });
});

describe('date formatting', () => {
  it('formats as DD MMM YYYY without timezone drift', () => {
    expect(toDisplayDate('2026-12-12')).toBe('12 Dec 2026');
    expect(toDisplayDate('2026-01-01')).toBe('1 Jan 2026');
    expect(toDisplayDate('not-a-date')).toBe('—');
  });

  it('round-trips through local Date objects', () => {
    const value = '2026-03-09';
    expect(toISODate(parseISODate(value))).toBe(value);
  });
});

describe('month helpers', () => {
  it('extracts and formats month keys', () => {
    expect(monthKey('2026-12-12')).toBe('2026-12');
    expect(monthLabel('2026-12')).toBe('Dec 2026');
    expect(monthLabel('2026-12', { long: true })).toBe('December 2026');
    expect(monthLabel('2026-03', { withYear: false })).toBe('Mar');
  });

  it('shifts months across year boundaries', () => {
    expect(addMonthsToKey('2026-01', -1)).toBe('2025-12');
    expect(addMonthsToKey('2025-12', 1)).toBe('2026-01');
    expect(addMonthsToKey('2026-06', -13)).toBe('2025-05');
  });

  it('builds a fixed-length month window', () => {
    expect(lastMonthKeys(3, '2026-02-10')).toEqual(['2025-12', '2026-01', '2026-02']);
  });

  it('knows month lengths including leap years', () => {
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2026-04')).toBe(30);
  });
});

describe('day helpers', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDaysToISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToISO('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes a Monday-based week start', () => {
    expect(startOfWeekISO('2026-12-12')).toBe('2026-12-07');
    expect(startOfWeekISO('2026-12-07')).toBe('2026-12-07');
    expect(startOfWeekISO('2026-12-13')).toBe('2026-12-07');
  });
});

describe('isWithin', () => {
  it('is inclusive of both bounds', () => {
    expect(isWithin('2026-12-12', '2026-12-12', '2026-12-12')).toBe(true);
    expect(isWithin('2026-12-11', '2026-12-12', '')).toBe(false);
    expect(isWithin('2026-12-13', '', '2026-12-12')).toBe(false);
    expect(isWithin('2026-12-12', '', '')).toBe(true);
  });
});