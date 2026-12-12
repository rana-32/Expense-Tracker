import { formatCurrency } from '../../lib/format.js';

function MiniStat({ label, value, tone = 'text-text', hint }) {
  return (
    <div className="rounded-card border border-border bg-surface px-4 py-3 shadow-card">
      <p className="text-xs font-medium text-text-muted">{label}</p>
      <p className={['mt-0.5 text-lg font-semibold tabular', tone].join(' ')}>{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

export function DebtSummaryCards({ totals, kind }) {
  if (kind === 'debt') {
    return (
      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <MiniStat
          label="Total amount I owe"
          value={formatCurrency(totals.oweOutstanding)}
          tone={totals.oweOutstanding > 0 ? 'text-danger' : 'text-text'}
          hint={`${totals.pendingDebtCount} unpaid ${totals.pendingDebtCount === 1 ? 'record' : 'records'}`}
        />
        <MiniStat label="Total borrowed" value={formatCurrency(totals.borrowedTotal)} />
        <MiniStat label="Total I have repaid" value={formatCurrency(totals.repaid)} tone="text-success" />
        <MiniStat
          label="Others owe me"
          value={formatCurrency(totals.owedToMeOutstanding)}
          tone={totals.owedToMeOutstanding > 0 ? 'text-success' : 'text-text'}
          hint={`${totals.pendingLendingCount} unpaid`}
        />
      </div>
    );
  }

  return (
    <div className="mb-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      <MiniStat
        label="Total others owe me"
        value={formatCurrency(totals.owedToMeOutstanding)}
        tone={totals.owedToMeOutstanding > 0 ? 'text-success' : 'text-text'}
        hint={`${totals.pendingLendingCount} unpaid ${totals.pendingLendingCount === 1 ? 'record' : 'records'}`}
      />
      <MiniStat label="Total lent" value={formatCurrency(totals.lentTotal)} />
      <MiniStat
        label="Total I have received back"
        value={formatCurrency(totals.receivedBack)}
        tone="text-success"
      />
      <MiniStat
        label="I owe others"
        value={formatCurrency(totals.oweOutstanding)}
        tone={totals.oweOutstanding > 0 ? 'text-danger' : 'text-text'}
        hint={`${totals.pendingDebtCount} unpaid`}
      />
    </div>
  );
}