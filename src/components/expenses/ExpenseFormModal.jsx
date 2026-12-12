import { useEffect, useId, useRef, useState } from 'react';
import { useTracker } from '../../hooks/useTracker.js';
import { todayISO } from '../../lib/date.js';
import { NOTE_MAX_LENGTH, validateExpenseForm } from '../../lib/validation.js';
import { addExpense, updateExpense } from '../../store/trackerStore.js';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { AmountInput, Field, Input, Select, Textarea } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { CategoryIcon } from '../categories/CategoryIcon.jsx';

const blankForm = () => ({
  amount: '',
  categoryId: '',
  date: todayISO(),
  note: '',
});

export function ExpenseFormModal({ open, onClose, expense = null, defaultCategoryId = '' }) {
  const state = useTracker();
  const toast = useToast();
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const amountRef = useRef(null);
  const fieldRefs = useRef({});
  const uid = useId();

  const isEdit = Boolean(expense);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    setForm(
      expense
        ? {
            amount: String(expense.amount),
            categoryId: expense.categoryId,
            date: expense.date,
            note: expense.note || '',
          }
        : { ...blankForm(), categoryId: defaultCategoryId || state.categories[0]?.id || '' }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expense?.id, defaultCategoryId]);

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateExpenseForm(form, {
      categories: state.categories,
      editingId: expense?.id,
    });

    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = ['amount', 'categoryId', 'date', 'note'].find((key) => result.errors[key]);
      fieldRefs.current[firstKey]?.focus?.();
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        updateExpense(expense.id, {
          amount: result.values.amount,
          categoryId: result.values.categoryId,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success('Expense updated.');
      } else {
        addExpense({
          amount: result.values.amount,
          categoryId: result.values.categoryId,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success('Expense added.');
      }
      onClose(true);
    } catch (error) {
      toast.error(
        error?.code === 'QUOTA_EXCEEDED'
          ? 'Storage is full. Export a backup, then clear old records.'
          : 'Could not save the expense. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => (submitting ? null : onClose(false))}
      title={isEdit ? 'Edit expense' : 'Add expense'}
      description={isEdit ? 'Update the details of this expense.' : 'Record money you spent.'}
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} disabled={submitting} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form={`expense-form-${uid}`} loading={submitting} fullWidth className="sm:w-auto">
            {isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id={`expense-form-${uid}`} onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Field label="Amount" htmlFor="expense-amount" error={errors.amount} required>
          <AmountInput
            id="expense-amount"
            ref={(node) => {
              fieldRefs.current.amount = node;
              amountRef.current = node;
            }}
            data-autofocus
            value={form.amount}
            onChange={update('amount')}
            error={errors.amount}
            placeholder="0.00"
            aria-describedby={errors.amount ? 'expense-amount-error' : undefined}
            autoComplete="off"
          />
        </Field>

        <Field label="Category" htmlFor="expense-category" error={errors.categoryId} required>
          <Select
            id="expense-category"
            ref={(node) => {
              fieldRefs.current.categoryId = node;
            }}
            value={form.categoryId}
            onChange={update('categoryId')}
            error={errors.categoryId}
          >
            <option value="">Select a category</option>
            {state.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </Field>

        {form.categoryId ? (
          <div className="flex items-center gap-2 rounded-field bg-surface-muted px-2.5 py-2">
            <CategoryIcon category={state.categories.find((c) => c.id === form.categoryId)} size="sm" />
            <span className="text-sm text-text-muted">
              {state.categories.find((c) => c.id === form.categoryId)?.name}
            </span>
          </div>
        ) : null}

        <Field label="Date" htmlFor="expense-date" error={errors.date} required>
          <Input
            id="expense-date"
            ref={(node) => {
              fieldRefs.current.date = node;
            }}
            type="date"
            value={form.date}
            onChange={update('date')}
            error={errors.date}
            max="2999-12-31"
          />
        </Field>

        <Field
          label="Note"
          htmlFor="expense-note"
          error={errors.note}
          hint={`Optional. ${form.note.length}/${NOTE_MAX_LENGTH} characters.`}
        >
          <Textarea
            id="expense-note"
            ref={(node) => {
              fieldRefs.current.note = node;
            }}
            value={form.note}
            onChange={update('note')}
            error={errors.note}
            maxLength={NOTE_MAX_LENGTH}
            placeholder="What was this for?"
            rows={2}
          />
        </Field>
      </form>
    </Modal>
  );
}