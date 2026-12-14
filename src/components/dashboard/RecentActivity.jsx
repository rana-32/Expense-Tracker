import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Receipt, Wallet } from 'lucide-react';
import { recentActivity } from '../../lib/analytics.js';
import { formatCurrency } from '../../lib/format.js';
import { toDisplayDate } from '../../lib/date.js';
import { CategoryIcon } from '../categories/CategoryIcon.jsx';
import { Tabs } from '../ui/Misc.jsx';
import { EmptyState } from '../ui/States.jsx';

export function RecentActivity({ expenses, incomes, categories, limit = 7 }) {
  const [view, setView] = useState('all');

  const rows = useMemo(() => {
    if (view === 'expenses') return recentActivity(expenses, [], limit);
    if (view === 'income') return recentActivity([], incomes, limit);
    return recentActivity(expenses, incomes, limit);
  }, [expenses, incomes, view, limit]);

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const isEmpty = expenses.length === 0 && incomes.length === 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 sm:px-5">
        <h2 className="text-sm font-semibold text-text">Recent activity</h2>
        <Tabs
          ariaLabel="Filter recent activity"
          value={view}
          onChange={setView}
          tabs={[
            { value: 'all', label: 'All' },
            { value: 'expenses', label: 'Expenses' },
            { value: 'income', label: 'Received' },
          ]}
        />
      </div>

      {isEmpty ? (
        <EmptyState
          icon={Receipt}
          title="Nothing recorded yet"
          description="Added expenses and received money will show up here."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={view === 'income' ? Wallet : Receipt}
          title={view === 'income' ? 'No money received yet' : 'No expenses yet'}
          description={
            view === 'income'
              ? 'Record an amount you received from home to see it here.'
              : 'Add an expense to see it here.'
          }
        />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((row) => {
            const isIncome = row.kind === 'income';
            const category = categoryMap.get(row.categoryId);
            return (
              <li key={`${row.kind}-${row.id}`} className="flex items-center gap-2.5 px-4 py-2.5 sm:px-5">
                {isIncome ? (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success-soft text-success" aria-hidden="true">
                    <ArrowDownLeft size={15} />
                  </span>
                ) : (
                  <CategoryIcon category={category} size="md" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text">
                    {row.note || (isIncome ? 'Money received' : category?.name || 'Expense')}
                  </p>
                  <p className="truncate text-xs text-text-muted">
                    {isIncome ? 'Received' : category?.name || 'Uncategorized'} ·{' '}
                    {toDisplayDate(row.date)}
                  </p>
                </div>

                <span
                  className={[
                    'flex shrink-0 items-center gap-0.5 text-sm font-semibold tabular',
                    isIncome ? 'text-success' : 'text-text',
                  ].join(' ')}
                >
                  {isIncome ? <ArrowUpRight size={12} aria-hidden="true" /> : <span aria-hidden="true">−</span>}
                  {formatCurrency(row.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}