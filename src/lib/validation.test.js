import { describe, expect, it } from 'vitest';
import {
  validateAmount,
  validateCategoryForm,
  validateDate,
  validateDebtForm,
  validateExpenseForm,
  validateIncomeForm,
  validateNote,
  validatePaymentForm,
  validatePersonName,
} from './validation.js';
import { DEFAULT_CATEGORIES } from './categories.js';

describe('validateAmount', () => {
  it('accepts positive numbers with up to two decimals', () => {
    expect(validateAmount('500').value).toBe(500);
    expect(validateAmount('500.5').value).toBe(500.5);
    expect(validateAmount('500.55').value).toBe(500.55);
    expect(validateAmount('1,200').value).toBe(1200);
    expect(validateAmount('৳750').value).toBe(750);
  });

  it('rejects empty, zero, negative and non-numeric input', () => {
    expect(validateAmount('').ok).toBe(false);
    expect(validateAmount('0').ok).toBe(false);
    expect(validateAmount('-50').ok).toBe(false);
    expect(validateAmount('abc').ok).toBe(false);
    expect(validateAmount('1.2.3').ok).toBe(false);
    expect(validateAmount(null).ok).toBe(false);
  });

  it('rejects more than two decimal places', () => {
    const result = validateAmount('10.123');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/2 decimal/);
  });

  it('rejects absurdly large amounts', () => {
    expect(validateAmount('9999999999999').ok).toBe(false);
  });
});

describe('validateDate', () => {
  it('requires a real ISO date', () => {
    expect(validateDate('2026-12-12').ok).toBe(true);
    expect(validateDate('').ok).toBe(false);
    expect(validateDate('2026-02-30').ok).toBe(false);
  });
});

describe('validateNote', () => {
  it('trims and enforces the length cap', () => {
    expect(validateNote('  lunch  ').value).toBe('lunch');
    expect(validateNote('a'.repeat(121)).ok).toBe(false);
    expect(validateNote('').ok).toBe(true);
  });
});

describe('validateExpenseForm', () => {
  it('passes with a complete valid form', () => {
    const result = validateExpenseForm(
      { amount: '500', date: '2026-12-12', note: 'Lunch', categoryId: 'cat-food' },
      { categories: DEFAULT_CATEGORIES }
    );
    expect(result.valid).toBe(true);
    expect(result.values).toMatchObject({ amount: 500, categoryId: 'cat-food', note: 'Lunch' });
  });

  it('collects errors for every invalid field', () => {
    const result = validateExpenseForm(
      { amount: '0', date: '', note: 'a'.repeat(200), categoryId: '' },
      { categories: DEFAULT_CATEGORIES }
    );
    expect(result.valid).toBe(false);
    expect(Object.keys(result.errors).sort()).toEqual(['amount', 'categoryId', 'date', 'note']);
  });

  it('rejects a category that no longer exists', () => {
    const result = validateExpenseForm(
      { amount: '100', date: '2026-12-12', note: '', categoryId: 'deleted-cat' },
      { categories: DEFAULT_CATEGORIES }
    );
    expect(result.errors.categoryId).toMatch(/no longer exists/);
  });
});

describe('validateIncomeForm', () => {
  it('does not require a category', () => {
    const result = validateIncomeForm({ amount: '5000', date: '2026-12-01', note: '' });
    expect(result.valid).toBe(true);
  });

  it('still validates amount and date', () => {
    const result = validateIncomeForm({ amount: '', date: 'bad', note: '' });
    expect(result.valid).toBe(false);
    expect(result.errors.amount).toBeTruthy();
    expect(result.errors.date).toBeTruthy();
  });
});

describe('validateCategoryForm', () => {
  it('accepts a unique name with color and icon', () => {
    const result = validateCategoryForm(
      { name: 'Snacks', color: '#123456', icon: 'coffee' },
      { categories: DEFAULT_CATEGORIES }
    );
    expect(result.valid).toBe(true);
  });

  it('rejects duplicate names case-insensitively', () => {
    const result = validateCategoryForm(
      { name: 'food', color: '#123456', icon: 'coffee' },
      { categories: DEFAULT_CATEGORIES }
    );
    expect(result.errors.name).toMatch(/already exists/);
  });

  it('allows keeping the same name while editing', () => {
    const categories = [
      ...DEFAULT_CATEGORIES,
      { id: 'c1', name: 'Snacks', color: '#123456', icon: 'coffee', isDefault: false },
    ];
    const result = validateCategoryForm(
      { name: 'Snacks', color: '#123456', icon: 'coffee' },
      { categories, editingId: 'c1' }
    );
    expect(result.valid).toBe(true);
  });

  it('requires a name', () => {
    const result = validateCategoryForm({ name: '  ', color: '#123456', icon: 'coffee' }, {});
    expect(result.errors.name).toBeTruthy();
  });
});
describe('validatePersonName', () => {
  it('requires a name', () => {
    expect(validatePersonName('').ok).toBe(false);
    expect(validatePersonName('   ').ok).toBe(false);
  });

  it('trims and accepts a normal name', () => {
    expect(validatePersonName('  Karim  ').value).toBe('Karim');
  });

  it('rejects very long names', () => {
    expect(validatePersonName('a'.repeat(61)).ok).toBe(false);
  });
});

describe('validateDebtForm', () => {
  it('accepts a complete record', () => {
    const result = validateDebtForm({ person: 'Karim', amount: '1000', date: '2026-12-01', note: '' });
    expect(result.valid).toBe(true);
    expect(result.values).toEqual({
      id: undefined,
      person: 'Karim',
      amount: 1000,
      date: '2026-12-01',
      note: '',
    });
  });

  it('flags a missing person', () => {
    const result = validateDebtForm({ person: '', amount: '1000', date: '2026-12-01' });
    expect(result.valid).toBe(false);
    expect(result.errors.person).toBeDefined();
  });

  it('rejects zero and negative amounts through the shared validator', () => {
    expect(validateDebtForm({ person: 'A', amount: '0', date: '2026-12-01' }).errors.amount).toBeDefined();
    expect(validateDebtForm({ person: 'A', amount: '-5', date: '2026-12-01' }).errors.amount).toBeDefined();
  });

  it('flags an invalid date', () => {
    expect(validateDebtForm({ person: 'A', amount: '10', date: '2026-02-30' }).errors.date).toBeDefined();
  });
});

describe('validatePaymentForm', () => {
  const record = { id: 'd1', person: 'Karim', amount: 1000, date: '2026-12-01' };

  it('accepts a payment within the remaining balance', () => {
    const result = validatePaymentForm({ amount: '400', date: '2026-12-05' }, { record, payments: [] });
    expect(result.valid).toBe(true);
    expect(result.values.amount).toBe(400);
  });

  it('accepts a payment that exactly clears the balance', () => {
    const result = validatePaymentForm({ amount: '600', date: '2026-12-05' }, {
      record,
      payments: [{ id: 'p1', recordId: 'd1', amount: 400 }],
    });
    expect(result.valid).toBe(true);
  });

  it('rejects a payment above the remaining balance', () => {
    const result = validatePaymentForm({ amount: '700', date: '2026-12-05' }, {
      record,
      payments: [{ id: 'p1', recordId: 'd1', amount: 400 }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.amount).toMatch(/cannot exceed/i);
  });

  it('says the record is already settled when nothing remains', () => {
    const result = validatePaymentForm({ amount: '10', date: '2026-12-05' }, {
      record,
      payments: [{ id: 'p1', recordId: 'd1', amount: 1000 }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.amount).toMatch(/fully paid/i);
  });

  it('excludes the payment being edited from the already-paid total', () => {
    const result = validatePaymentForm(
      { amount: '1000', date: '2026-12-05' },
      {
        record,
        payments: [{ id: 'p1', recordId: 'd1', amount: 1000 }],
        editingId: 'p1',
      }
    );
    expect(result.valid).toBe(true);
  });
});
