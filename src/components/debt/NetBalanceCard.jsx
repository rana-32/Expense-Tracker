import { ArrowDownLeft, ArrowUpRight, Scale } from 'lucide-react';
import { formatCurrency } from '../../lib/format.js';

const TONES = {
  success: {
    accent: 'success',
    value: 'text-success',
    icon: 'bg-success-soft text-success',
    badge: 'bg-success-soft text-success',
    headline: 'পাওনা বেশি · You are in profit',
  },
  danger: {
    accent: 'danger',
    value: 'text-danger',
    icon: 'bg-danger-soft text-danger',
    badge: 'bg-danger-soft text-danger',
    headline: 'দেনা বেশি · You are in loss',
  },
  neutral: {
    accent: 'success',
    value: 'text-text',
    icon: 'bg-success-soft text-success',
    badge: 'bg-surface-muted text-text-muted',
    headline: 'হিসাব সমান · Balanced',
  },
};

export function NetBalanceCard({ totals }) {
  const receivable = totals.owedToMeOutstanding;
  const payable = totals.oweOutstanding;
  const net = totals.netPosition;

  const tone = net > 0 ? 'success' : net < 0 ? 'danger' : 'neutral';
  const meta = net === 0 ? TONES.neutral : TONES[tone];

  return (
    <div
      className="rounded-card border p-4 shadow-card sm:p-5"
      style={{
        backgroundImage: `linear-gradient(135deg, var(--color-${meta.accent}-soft), var(--color-surface) 70%)`,
        borderColor: `color-mix(in oklch, var(--color-${meta.accent}) 32%, transparent)`,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={['flex h-7 w-7 items-center justify-center rounded-field', meta.icon].join(' ')}
              aria-hidden="true"
            >
              <Scale size={14} strokeWidth={2.2} />
            </span>
            <h2 className="text-sm font-semibold text-text">Net Balance</h2>
          </div>
          <p className="mt-1 text-xs text-text-muted">Others Owe Me − I Owe Others · unpaid only</p>
        </div>

        <span className={['max-w-full rounded-full px-2.5 py-1 text-xs font-semibold leading-snug', meta.badge].join(' ')}>
          {meta.headline}
        </span>
      </div>

      <p className={['mt-3 text-3xl font-semibold tracking-tight tabular', meta.value].join(' ')}>
        {formatCurrency(net, { showSign: true })}
      </p>
      <p className="mt-0.5 text-xs text-text-muted">Final Balance</p>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-field border border-border bg-surface px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            <ArrowDownLeft size={13} className="text-success" aria-hidden="true" />
            <p className="text-xs font-medium text-text-muted">Total Receivable · Others owe me</p>
          </div>
          <p className={['mt-1 text-lg font-semibold tabular', receivable > 0 ? 'text-success' : 'text-text'].join(' ')}>
            {formatCurrency(receivable)}
          </p>
        </div>

        <div className="rounded-field border border-border bg-surface px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            <ArrowUpRight size={13} className="text-danger" aria-hidden="true" />
            <p className="text-xs font-medium text-text-muted">Total Payable · I owe others</p>
          </div>
          <p className={['mt-1 text-lg font-semibold tabular', payable > 0 ? 'text-danger' : 'text-text'].join(' ')}>
            {formatCurrency(payable)}
          </p>
        </div>
      </div>
    </div>
  );
}
