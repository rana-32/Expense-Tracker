import { useEffect, useId, useRef, useState } from 'react';
import { todayISO } from '../../lib/date.js';
import { NOTE_MAX_LENGTH, validateIncomeForm } from '../../lib/validation.js';
import { addIncome, updateIncome } from '../../store/trackerStore.js';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { AmountInput, Field, Input, Textarea } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';

const blankForm = () => ({ amount: '', date: todayISO(), note: '' });

export function IncomeFormModal({ open, onClose, record = null }) {
  const toast = useToast();
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const fieldRefs = useRef({});
  const uid = useId();

  const isEdit = Boolean(record);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    setForm(
      record
        ? { amount: String(record.amount), date: record.date, note: record.note || '' }
        : blankForm()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id]);

  const update = (key) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateIncomeForm(form, { editingId: record?.id });

    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = ['amount', 'date', 'note'].find((key) => result.errors[key]);
      fieldRefs.current[firstKey]?.focus?.();
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        updateIncome(record.id, {
          amount: result.values.amount,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success('Money received record updated.');
      } else {
        addIncome({
          amount: result.values.amount,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success('Money received added.');
      }
      onClose(true);
    } catch (error) {
      toast.error(
        error?.code === 'QUOTA_EXCEEDED'
          ? 'Storage is full. Export a backup, then clear old records.'
          : 'Could not save the record. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => (submitting ? null : onClose(false))}
      title={isEdit ? 'Edit money received' : 'Add money received'}
      description={
        isEdit ? 'Update this record.' : 'Record money you received from home or family.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} disabled={submitting} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form={`income-form-${uid}`} loading={submitting} fullWidth className="sm:w-auto">
            {isEdit ? 'Save changes' : 'Add money'}
          </Button>
        </>
      }
    >
      <form id={`income-form-${uid}`} onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Field label="Amount received" htmlFor="income-amount" error={errors.amount} required>
          <AmountInput
            id="income-amount"
            ref={(node) => {
              fieldRefs.current.amount = node;
            }}
            data-autofocus
            value={form.amount}
            onChange={update('amount')}
            error={errors.amount}
            placeholder="0.00"
            autoComplete="off"
          />
        </Field>

        <Field label="Date received" htmlFor="income-date" error={errors.date} required>
          <Input
            id="income-date"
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
          htmlFor="income-note"
          error={errors.note}
          hint={`Optional. ${form.note.length}/${NOTE_MAX_LENGTH} characters.`}
        >
          <Textarea
            id="income-note"
            ref={(node) => {
              fieldRefs.current.note = node;
            }}
            value={form.note}
            onChange={update('note')}
            error={errors.note}
            maxLength={NOTE_MAX_LENGTH}
            placeholder="For example: from home"
            rows={2}
          />
        </Field>
      </form>
    </Modal>
  );
}