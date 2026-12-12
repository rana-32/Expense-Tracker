import { useEffect, useId, useRef, useState } from 'react';
import { todayISO } from '../../lib/date.js';
import { KIND_LABELS, summarizeRecord } from '../../lib/debt.js';
import { formatCurrency } from '../../lib/format.js';
import { NOTE_MAX_LENGTH, validatePaymentForm } from '../../lib/validation.js';
import { addDebtPayment, updateDebtPayment } from '../../store/trackerStore.js';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { AmountInput, Field, Input, Textarea } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { ProgressBar } from '../ui/Misc.jsx';

const blankForm = () => ({
  amount: '',
  date: todayISO(),
  note: '',
});

export function PaymentModal({ open, onClose, kind = 'debt', record = null, payment = null, payments = [] }) {
  const toast = useToast();
  const labels = KIND_LABELS[kind] || KIND_LABELS.debt;
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const fieldRefs = useRef({});
  const uid = useId();

  const isEdit = Boolean(payment);

  const siblingPayments = (payments || []).filter((item) => item.recordId === record?.id);
  const summary = record ? summarizeRecord(record, siblingPayments) : null;

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    setForm(
      payment
        ? { amount: String(payment.amount), date: payment.date, note: payment.note || '' }
        : blankForm()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, payment?.id, record?.id]);

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validatePaymentForm(form, {
      record,
      payments: siblingPayments,
      editingId: payment?.id,
    });

    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = ['amount', 'date', 'note'].find((key) => result.errors[key]);
      fieldRefs.current[firstKey]?.focus?.();
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        updateDebtPayment(payment.id, {
          amount: result.values.amount,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success('Payment updated.');
      } else {
        addDebtPayment({
          recordId: record.id,
          amount: result.values.amount,
          date: result.values.date,
          note: result.values.note,
        });
        toast.success(kind === 'debt' ? 'Repayment recorded.' : 'Payment received recorded.');
      }
      onClose(true);
    } catch (error) {
      toast.error(
        error?.code === 'QUOTA_EXCEEDED'
          ? 'Storage is full. Export a backup, then clear old records.'
          : 'Could not save the payment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const remainingForThis = summary
    ? Math.max(0, summary.remaining + (isEdit ? payment.amount : 0))
    : 0;

  return (
    <Modal
      open={open}
      onClose={() => (submitting ? null : onClose(false))}
      title={isEdit ? 'Edit payment' : labels.actionLabel}
      description={
        record
          ? `${record.person} · ${labels.remainingLabel.toLowerCase()} ${formatCurrency(remainingForThis)}`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} disabled={submitting} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form={`payment-form-${uid}`} loading={submitting} fullWidth className="sm:w-auto">
            {isEdit ? 'Save changes' : 'Record payment'}
          </Button>
        </>
      }
    >
      {summary ? (
        <div className="mb-3.5 rounded-field border border-border bg-surface-muted px-3 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">{labels.amountLabel}</span>
            <span className="text-sm font-semibold text-text tabular">{formatCurrency(summary.amount)}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">{labels.paidLabel}</span>
            <span className="text-sm font-semibold text-success tabular">{formatCurrency(summary.paid)}</span>
          </div>
          <ProgressBar
            value={summary.progressPercent}
            label="Payment progress"
            className="mt-2"
            color="var(--color-success)"
            minVisible={1}
          />
        </div>
      ) : null}

      <form id={`payment-form-${uid}`} onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Field
          label="Payment amount"
          htmlFor="payment-amount"
          error={errors.amount}
          hint={summary ? `Up to ${formatCurrency(remainingForThis)} remaining.` : undefined}
          required
        >
          <AmountInput
            id="payment-amount"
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

        <Field label="Date" htmlFor="payment-date" error={errors.date} required>
          <Input
            id="payment-date"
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
          htmlFor="payment-note"
          error={errors.note}
          hint={`Optional. ${form.note.length}/${NOTE_MAX_LENGTH} characters.`}
        >
          <Textarea
            id="payment-note"
            ref={(node) => {
              fieldRefs.current.note = node;
            }}
            value={form.note}
            onChange={update('note')}
            error={errors.note}
            maxLength={NOTE_MAX_LENGTH}
            placeholder="How was this paid?"
            rows={2}
          />
        </Field>
      </form>
    </Modal>
  );
}