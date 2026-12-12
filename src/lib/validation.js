import { isValidISODate, todayISO } from './date.js';
import { isDuplicateCategoryName } from './categories.js';

export const NOTE_MAX_LENGTH = 120;
export const NAME_MAX_LENGTH = 32;
export const PERSON_MAX_LENGTH = 60;
export const MAX_AMOUNT = 1000000000000;

export function validateAmount(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') return { ok: false, error: 'Enter an amount.' };

  const cleaned = text.replace(/[\s,৳]/g, '');
  if (!/^\d*\.?\d*$/.test(cleaned)) {
    return { ok: false, error: 'Use digits only, for example 500 or 500.50.' };
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { ok: false, error: 'Enter a valid number.' };
  if (value <= 0) return { ok: false, error: 'Amount must be greater than zero.' };
  if (value > MAX_AMOUNT) return { ok: false, error: 'Amount is too large.' };
  if (/\.\d{3,}$/.test(cleaned)) {
    return { ok: false, error: 'Use at most 2 decimal places.' };
  }

  return { ok: true, value: Math.round(value * 100) / 100 };
}

export function validateDate(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, error: 'Pick a date.' };
  if (!isValidISODate(text)) return { ok: false, error: 'That date is not valid.' };
  return { ok: true, value: text };
}

export function validateNote(raw) {
  const text = String(raw ?? '').trim();
  if (text.length > NOTE_MAX_LENGTH) {
    return { ok: false, error: `Keep the note under ${NOTE_MAX_LENGTH} characters.` };
  }
  return { ok: true, value: text };
}

export function validateExpenseForm(form, { categories = [], editingId = null } = {}) {
  const errors = {};
  const amount = validateAmount(form.amount);
  if (!amount.ok) errors.amount = amount.error;

  const date = validateDate(form.date);
  if (!date.ok) errors.date = date.error;

  const note = validateNote(form.note);
  if (!note.ok) errors.note = note.error;

  let categoryId = form.categoryId;
  if (!categoryId) {
    errors.categoryId = 'Choose a category.';
  } else if (!categories.some((category) => category.id === categoryId)) {
    errors.categoryId = 'That category no longer exists. Choose another.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      id: editingId || undefined,
      amount: amount.ok ? amount.value : 0,
      date: date.ok ? date.value : todayISO(),
      note: note.ok ? note.value : '',
      categoryId,
    },
  };
}

export function validateIncomeForm(form, { editingId = null } = {}) {
  const errors = {};
  const amount = validateAmount(form.amount);
  if (!amount.ok) errors.amount = amount.error;

  const date = validateDate(form.date);
  if (!date.ok) errors.date = date.error;

  const note = validateNote(form.note);
  if (!note.ok) errors.note = note.error;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      id: editingId || undefined,
      amount: amount.ok ? amount.value : 0,
      date: date.ok ? date.value : todayISO(),
      note: note.ok ? note.value : '',
    },
  };
}

export function validatePersonName(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, error: 'Enter a name.' };
  if (text.length > PERSON_MAX_LENGTH) {
    return { ok: false, error: `Keep the name under ${PERSON_MAX_LENGTH} characters.` };
  }
  return { ok: true, value: text };
}

export function validateDebtForm(form, { editingId = null } = {}) {
  const errors = {};

  const person = validatePersonName(form.person);
  if (!person.ok) errors.person = person.error;

  const amount = validateAmount(form.amount);
  if (!amount.ok) errors.amount = amount.error;

  const date = validateDate(form.date);
  if (!date.ok) errors.date = date.error;

  const note = validateNote(form.note);
  if (!note.ok) errors.note = note.error;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      id: editingId || undefined,
      person: person.ok ? person.value : '',
      amount: amount.ok ? amount.value : 0,
      date: date.ok ? date.value : todayISO(),
      note: note.ok ? note.value : '',
    },
  };
}

export function validatePaymentForm(form, { record = null, payments = [], editingId = null } = {}) {
  const errors = {};

  const amount = validateAmount(form.amount);
  if (!amount.ok) {
    errors.amount = amount.error;
  } else if (record) {
    const others = (Array.isArray(payments) ? payments : []).filter(
      (payment) => payment.id !== editingId
    );
    const alreadyPaid = others.reduce(
      (total, payment) => total + (Number(payment.amount) > 0 ? Number(payment.amount) : 0),
      0
    );
    const remaining = Math.round((Number(record.amount) - alreadyPaid) * 100) / 100;
    if (amount.value > remaining + 0.001) {
      errors.amount =
        remaining <= 0
          ? 'This is already fully paid.'
          : `Amount cannot exceed the remaining ${remaining.toFixed(2)}.`;
    }
  }

  const date = validateDate(form.date);
  if (!date.ok) errors.date = date.error;

  const note = validateNote(form.note);
  if (!note.ok) errors.note = note.error;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      id: editingId || undefined,
      amount: amount.ok ? amount.value : 0,
      date: date.ok ? date.value : todayISO(),
      note: note.ok ? note.value : '',
    },
  };
}

export function validateCategoryForm(form, { categories = [], editingId = null } = {}) {
  const errors = {};
  const name = String(form.name ?? '').trim();

  if (!name) {
    errors.name = 'Give the category a name.';
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Keep the name under ${NAME_MAX_LENGTH} characters.`;
  } else if (isDuplicateCategoryName(categories, name, editingId)) {
    errors.name = 'A category with that name already exists.';
  }

  if (!form.color) errors.color = 'Pick a color.';
  if (!form.icon) errors.icon = 'Pick an icon.';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      id: editingId || undefined,
      name,
      color: form.color,
      icon: form.icon,
    },
  };
}