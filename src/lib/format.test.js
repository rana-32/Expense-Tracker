import { describe, expect, it } from 'vitest';
import { formatBytes, formatCurrency, formatNumber, formatPercent } from './format.js';

describe('formatCurrency', () => {
  it('prefixes taka and groups in the lakh style', () => {
    expect(formatCurrency(500)).toBe('৳500');
    expect(formatCurrency(1000)).toBe('৳1,000');
    expect(formatCurrency(100000)).toBe('৳1,00,000');
    expect(formatCurrency(10000000)).toBe('৳1,00,00,000');
  });

  it('keeps up to two decimals only when needed', () => {
    expect(formatCurrency(500.5)).toBe('৳500.5');
    expect(formatCurrency(500.505)).toBe('৳500.51');
    expect(formatCurrency(500.0)).toBe('৳500');
  });

  it('renders negatives with the minus sign before the taka symbol', () => {
    expect(formatCurrency(-500)).toBe('-৳500');
    expect(formatCurrency(-1234.5)).toBe('-৳1,234.5');
  });

  it('never emits NaN', () => {
    expect(formatCurrency(undefined)).toBe('৳0');
    expect(formatCurrency('abc')).toBe('৳0');
    expect(formatCurrency(NaN)).toBe('৳0');
  });

  it('supports explicit plus signs for received money', () => {
    expect(formatCurrency(5000, { showSign: true })).toBe('+৳5,000');
    expect(formatCurrency(0, { showSign: true })).toBe('৳0');
    expect(formatCurrency(-10, { showSign: true })).toBe('-৳10');
  });

  it('supports compact lakh and crore forms', () => {
    expect(formatCurrency(150000, { compact: true })).toBe('৳1.5L');
    expect(formatCurrency(25000000, { compact: true })).toBe('৳2.5Cr');
  });
});

describe('formatNumber', () => {
  it('groups digits', () => {
    expect(formatNumber(1234567)).toBe('12,34,567');
    expect(formatNumber(0)).toBe('0');
  });
});

describe('formatPercent', () => {
  it('clamps and rounds', () => {
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(33.4)).toBe('33%');
    expect(formatPercent(140)).toBe('100%');
    expect(formatPercent(-5)).toBe('0%');
    expect(formatPercent(Number.NaN)).toBe('0%');
  });
});

describe('formatBytes', () => {
  it('scales units', () => {
    expect(formatBytes(0)).toBe('0 KB');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
  });
});