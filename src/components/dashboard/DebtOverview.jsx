import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, HandCoins } from 'lucide-react';
import { KIND_LABELS, pendingPayments, recentDebtActivity } from '../../lib/debt.js';
import { formatCurrency } from '../../lib/format.js';
import { toDisplayDate } from '../../lib/date.js';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { StatusBadge } from '../debt/StatusBadge.jsx';

export function DebtOverview({ debts, lendings, payments, totals }) {
  const empty = debts.length === 0 && lendings.length === 0;
  const pending = pendingPayments(debts, lendings, payments, 4);
  const activity = recentDebtActivity(debts, lendings, payments, 5);

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-1.5">
            <HandCoins size={14} className="text-text-subtle" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-text">Debt & lending</h2>
          </div>
          <Link to="/debt" className="text-xs font-medium text-primary hover:underline">
            Manage
          </Link>
        </div>

        {empty ? (
          <EmptyState
            icon={HandCoins}
            title="Nothing owed in either direction"
            description="Track borrowed and lent money here without affecting your expense totals."
          />
        ) : (
          <ul className="divide-y divide-border">
            {activity.map((entry) => {
              const isPayment = entry.type === 'payment';
              const labels = KIND_LABELS[entry.kind];
              const isDebt = entry.kind === 'debt';
              const otherParty = entry.record.person;
              const amount = isPayment ? entry.payment.amount : entry.record.amount;
              const note = isPayment ? entry.payment.note : entry.record.note;

              return (
                <li key={`${entry.type}-${entry.payment?.id || entry.record.id}`} className="flex items-center gap-2.5 px-4 py-2.5 sm:px-5">
                  <span
                    className={[
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                      isDebt ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    {isDebt ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text">
                      {isPayment ? labels.actionLabel : `${labels.amountLabel} · ${otherParty}`}
                    </p>
                    <p className="truncate text-xs text-text-muted">
                      {isPayment ? otherParty : 'New record'} · {toDisplayDate(entry.date)}
                      {note ? ` · ${note}` : ''}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-text tabular">
                    {formatCurrency(amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface-muted px-4 py-2.5 sm:px-5">
          <div>
            <p className="text-xs text-text-muted">I owe</p>
            <p className="text-sm font-semibold text-danger tabular">
              {formatCurrency(totals.oweOutstanding)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-text-muted">Owed to me</p>
            <p className="text-sm font-semibold text-success tabular">
              {formatCurrency(totals.owedToMeOutstanding)}
            </p>
          </div>
        </div>
      </Card>

      <Card className="lg:col-span-2">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">Pending payments</h2>
          <Link to="/debt" className="text-xs font-medium text-primary hover:underline">
            All
          </Link>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            icon={HandCoins}
            title="Nothing pending"
            description="Open balances from borrowed and lent money will show up here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {pending.map((row) => (
              <li key={row.id} className="px-4 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text">{row.person}</p>
                    <p className="truncate text-xs text-text-muted">
                      {KIND_LABELS[row.kind].tabLabel} · {toDisplayDate(row.date)}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-xs text-text-muted tabular">
                    {formatCurrency(row.paid)} of {formatCurrency(row.amount)}
                  </span>
                  <span className="text-sm font-semibold text-text tabular">
                    {formatCurrency(row.remaining)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Link
          to="/debt"
          className="flex items-center justify-center gap-0.5 border-t border-border px-4 py-2 text-xs font-medium text-primary hover:bg-surface-hover"
        >
          Open Debt & Lending
          <ChevronRight size={12} aria-hidden="true" />
        </Link>
      </Card>
    </div>
  );
}