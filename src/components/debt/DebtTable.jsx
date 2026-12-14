import { Pencil, Plus, Trash2 } from 'lucide-react';
import { KIND_LABELS, PAYMENT_STATUS } from '../../lib/debt.js';
import { formatCurrency } from '../../lib/format.js';
import { toDisplayDate } from '../../lib/date.js';
import { IconButton } from '../ui/Button.jsx';
import { ProgressBar } from '../ui/Misc.jsx';
import { StatusBadge } from './StatusBadge.jsx';

function PersonButton({ person, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen()}
      className="block max-w-full truncate text-left text-sm font-medium text-text underline-offset-2 hover:text-primary hover:underline"
      title={`View ${person}'s history`}
    >
      {person}
    </button>
  );
}

function RowActionButtons({ row, labels, onPay, onEdit, onDelete, size = 'icon-sm' }) {
  const settled = row.status === PAYMENT_STATUS.paid;
  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconButton
        label={settled ? 'Already settled' : labels.actionLabel}
        size={size}
        onClick={() => onPay(row)}
        disabled={settled}
        className="hover:bg-primary-soft hover:text-primary"
      >
        <Plus size={14} />
      </IconButton>
      <IconButton label={`Edit ${labels.noun}`} size={size} onClick={() => onEdit(row)}>
        <Pencil size={14} />
      </IconButton>
      <IconButton
        label={`Delete ${labels.noun}`}
        size={size}
        onClick={() => onDelete(row)}
        className="hover:bg-danger-soft hover:text-danger"
      >
        <Trash2 size={14} />
      </IconButton>
    </div>
  );
}

export function DebtTable({ rows, kind, onOpenPerson, onPay, onEdit, onDelete }) {
  const labels = KIND_LABELS[kind] || KIND_LABELS.debt;

  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border text-xs font-medium uppercase tracking-wide text-text-subtle">
              <th scope="col" className="px-4 py-2 font-medium">{labels.personLabel}</th>
              <th scope="col" className="px-3 py-2 font-medium">Date</th>
              <th scope="col" className="px-3 py-2 font-medium">Note</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">{labels.amountLabel}</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">{labels.paidLabel}</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Remaining</th>
              <th scope="col" className="px-3 py-2 font-medium">Status</th>
              <th scope="col" className="px-2.5 py-2 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                <td className="max-w-[130px] px-4 py-2.5">
                  <PersonButton person={row.person} onOpen={() => onOpenPerson(row.person)} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-sm text-text-muted tabular">
                  {toDisplayDate(row.date)}
                </td>
                <td className="max-w-[180px] px-3 py-2.5">
                  <span className="block truncate text-sm text-text-muted" title={row.note || undefined}>
                    {row.note || <span className="text-text-subtle">No note</span>}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-semibold text-text tabular">
                  {formatCurrency(row.amount)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm text-success tabular">
                  {formatCurrency(row.paid)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-semibold tabular">
                  <span className={row.remaining > 0 ? 'text-text' : 'text-text-subtle'}>
                    {formatCurrency(row.remaining)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-2.5 py-2.5">
                  <RowActionButtons
                    row={row}
                    labels={labels}
                    onPay={onPay}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-border lg:hidden">
        {rows.map((row) => (
          <li key={row.id} className="px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <PersonButton person={row.person} onOpen={() => onOpenPerson(row.person)} />
              <StatusBadge status={row.status} />
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <p className="text-xs text-text-muted">
                {toDisplayDate(row.date)}
                {row.note ? ` · ${row.note}` : ''}
              </p>
              <p className="shrink-0 text-sm font-semibold text-text tabular">
                {formatCurrency(row.remaining)}
                <span className="ml-1 text-xs font-normal text-text-subtle">left</span>
              </p>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-text-muted tabular">
                {formatCurrency(row.paid)} of {formatCurrency(row.amount)}
              </span>
              <ProgressBar
                value={row.progressPercent}
                label="Payment progress"
                className="flex-1"
                color="var(--color-success)"
                minVisible={row.progressPercent > 0 ? 2 : 0}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p className="text-xs text-text-subtle">
                {row.paymentCount} {row.paymentCount === 1 ? 'payment' : 'payments'}
              </p>
              <RowActionButtons
                row={row}
                labels={labels}
                onPay={onPay}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}