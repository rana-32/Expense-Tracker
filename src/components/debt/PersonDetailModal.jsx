import { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { KIND_LABELS, PAYMENT_STATUS, personHistory, summarizeRecords } from '../../lib/debt.js';
import { formatCurrency } from '../../lib/format.js';
import { toDisplayDate } from '../../lib/date.js';
import { Modal } from '../ui/Modal.jsx';
import { Button, IconButton } from '../ui/Button.jsx';
import { ProgressBar } from '../ui/Misc.jsx';
import { EmptyState } from '../ui/States.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function PersonDetailModal({
  open,
  onClose,
  person,
  kind,
  records = [],
  payments = [],
  onAddPayment,
  onEditPayment,
  onDeletePayment,
  onAddRecord,
}) {
  const labels = KIND_LABELS[kind] || KIND_LABELS.debt;

  const rows = useMemo(
    () =>
      summarizeRecords(records, payments).sort((a, b) => {
        if (b.remaining !== a.remaining) return b.remaining - a.remaining;
        return String(b.date).localeCompare(String(a.date));
      }),
    [records, payments]
  );

  const history = useMemo(() => personHistory(records, payments), [records, payments]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (accumulator, row) => ({
          original: accumulator.original + row.amount,
          paid: accumulator.paid + row.paid,
          remaining: accumulator.remaining + row.remaining,
        }),
        { original: 0, paid: 0, remaining: 0 }
      ),
    [rows]
  );

  const recordIndex = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);

  if (!person) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={person}
      description={`${labels.tabLabel} · ${rows.length} ${rows.length === 1 ? 'record' : 'records'}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} fullWidth className="sm:w-auto">
            Close
          </Button>
          <Button onClick={() => onAddRecord()} fullWidth className="sm:w-auto">
            <Plus size={15} aria-hidden="true" />
            Add {labels.noun}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-field border border-border bg-surface-muted px-2.5 py-2">
          <p className="text-xs font-medium text-text-muted">{labels.amountLabel}</p>
          <p className="mt-0.5 text-sm font-semibold text-text tabular">
            {formatCurrency(totals.original)}
          </p>
        </div>
        <div className="rounded-field border border-border bg-surface-muted px-2.5 py-2">
          <p className="text-xs font-medium text-text-muted">{labels.paidLabel}</p>
          <p className="mt-0.5 text-sm font-semibold text-success tabular">
            {formatCurrency(totals.paid)}
          </p>
        </div>
        <div className="rounded-field border border-border bg-surface-muted px-2.5 py-2">
          <p className="text-xs font-medium text-text-muted">Remaining</p>
          <p className="mt-0.5 text-sm font-semibold text-text tabular">
            {formatCurrency(totals.remaining)}
          </p>
        </div>
      </div>

      <section className="mt-4">
        <h3 className="mb-2 text-sm font-semibold text-text">
          {kind === 'debt' ? 'Borrowed records' : 'Lent records'}
        </h3>
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="rounded-field border border-border px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text tabular">
                    {formatCurrency(row.amount)}
                    <span className="ml-1.5 text-xs font-normal text-text-muted">
                      {toDisplayDate(row.date)}
                    </span>
                  </p>
                  {row.note ? <p className="mt-0.5 text-xs text-text-muted">{row.note}</p> : null}
                </div>
                <StatusBadge status={row.status} />
              </div>

              <div className="mt-2 flex items-center gap-2">
                <ProgressBar
                  value={row.progressPercent}
                  label="Payment progress"
                  className="flex-1"
                  color="var(--color-success)"
                  minVisible={row.progressPercent > 0 ? 2 : 0}
                />
                <span className="shrink-0 text-xs text-text-muted tabular">
                  {formatCurrency(row.paid)} / {formatCurrency(row.amount)}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-text-muted tabular">
                  Remaining {formatCurrency(row.remaining)}
                </span>
                <Button
                  size="sm"
                  variant={row.status === PAYMENT_STATUS.paid ? 'secondary' : 'secondary'}
                  disabled={row.status === PAYMENT_STATUS.paid}
                  onClick={() => onAddPayment(row)}
                >
                  <Plus size={13} aria-hidden="true" />
                  {labels.actionLabel}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4">
        <h3 className="mb-2 text-sm font-semibold text-text">Transaction history</h3>
        {history.length === 0 ? (
          <EmptyState
            icon={ArrowUpRight}
            title="No activity yet"
            description="Records and payments for this person will appear here."
          />
        ) : (
          <ul className="divide-y divide-border rounded-field border border-border">
            {history.map((entry) => {
              const isPayment = entry.type === 'payment';
              const parent = recordIndex.get(entry.recordId);
              const payment = isPayment
                ? (parent?.payments || []).find((item) => item.id === entry.id.replace('payment-', ''))
                : null;
              return (
                <li key={entry.id} className="flex items-center gap-2.5 px-3 py-2.5">
                  <span
                    className={[
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                      isPayment ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    {isPayment ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text">
                      {isPayment ? labels.actionLabel : `${labels.amountLabel} recorded`}
                    </p>
                    <p className="truncate text-xs text-text-muted">
                      {toDisplayDate(entry.date)}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-text tabular">
                    {isPayment ? '−' : '+'}
                    {formatCurrency(entry.amount)}
                  </span>

                  {isPayment && payment ? (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton
                        label="Edit payment"
                        size="icon-sm"
                        onClick={() => onEditPayment(parent, payment)}
                      >
                        <Pencil size={13} />
                      </IconButton>
                      <IconButton
                        label="Delete payment"
                        size="icon-sm"
                        onClick={() => onDeletePayment(payment)}
                        className="hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Modal>
  );
}