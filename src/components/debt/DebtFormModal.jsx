import { useEffect, useId, useRef, useState } from 'react';
import { todayISO } from '../../lib/date.js';
import { KIND_LABELS } from '../../lib/debt.js';
import { NOTE_MAX_LENGTH, PERSON_MAX_LENGTH, validateDebtForm } from '../../lib/validation.js';
import { addDebtRecord, updateDebtRecord } from '../../store/trackerStore.js';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { AmountInput, Field, Input, Textarea } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';

const blankForm = () => ({
  person: '',
  amount: '',
  date: todayISO(),
  note: '',
});

export function DebtFormModal({ open, onClose, kind = 'debt', record = null, defaultPerson = '' }) {
  const toast = useToast();
  const labels = KIND_LABELS[kind] || KIND_LABELS.debt;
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
        ? {
            person: record.person,
            amount: String(record.amount),
            date: record.date,
            note: record.note || '',
          }
        : { ...blankForm(), person: defaultPerson }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id, kind, defaultPerson]);

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateDebtForm(form, { editingId: record?.id });

    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = ['person', 'amount', 'date', 'note'].find((key) => result.errors[key]);
      fieldRefs.current[firstKey]?.focus?.();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        person: result.values.person,
        amount: result.values.amount,
        date: result.values.date,
        note: result.values.note,
      };
      if (isEdit) {
        updateDebtRecord(kind, record.id, payload);
        toast.success(`Updated the ${labels.noun} with ${result.values.person}.`);
      } else {
        addDebtRecord(kind, payload);
        toast.success(
          kind === 'debt'
            ? `Recorded ${labels.noun} to ${result.values.person}.`
            : `Recorded money lent to ${result.values.person}.`
        );
      }
      onClose(true);
    } catch (error) {
      toast.error(
        error?.code === 'QUOTA_EXCEEDED'
          ? 'Storage is full. Export a backup, then clear old records.'
          : `Could not save the ${labels.noun}. Please try again.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => (submitting ? null : onClose(false))}
      title={
        isEdit
          ? `Edit ${labels.noun}`
          : kind === 'debt'
            ? 'Add money you owe'
            : 'Add money you lent'
      }
      description={
        isEdit
          ? 'Update the details of this record. Payments are managed separately.'
          : labels.description
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} disabled={submitting} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form={`debt-form-${uid}`} loading={submitting} fullWidth className="sm:w-auto">
            {isEdit ? 'Save changes' : kind === 'debt' ? 'Add debt' : 'Add lending'}
          </Button>
        </>
      }
    >
      <form id={`debt-form-${uid}`} onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Field label={labels.personLabel} htmlFor="debt-person" error={errors.person} required>
          <Input
            id="debt-person"
            ref={(node) => {
              fieldRefs.current.person = node;
            }}
            data-autofocus
            value={form.person}
            onChange={update('person')}
            error={errors.person}
            placeholder="Person's name"
            maxLength={PERSON_MAX_LENGTH}
            autoComplete="off"
          />
        </Field>

        <Field label={`${labels.amountLabel} amount`} htmlFor="debt-amount" error={errors.amount} required>
          <AmountInput
            id="debt-amount"
            ref={(node) => {
              fieldRefs.current.amount = node;
            }}
            value={form.amount}
            onChange={update('amount')}
            error={errors.amount}
            placeholder="0.00"
            autoComplete="off"
          />
        </Field>

        <Field label="Date" htmlFor="debt-date" error={errors.date} required>
          <Input
            id="debt-date"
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
          htmlFor="debt-note"
          error={errors.note}
          hint={`Optional. ${form.note.length}/${NOTE_MAX_LENGTH} characters.`}
        >
          <Textarea
            id="debt-note"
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