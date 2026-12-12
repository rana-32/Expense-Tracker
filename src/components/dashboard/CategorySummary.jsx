import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatPercent } from '../../lib/format.js';
import { CategoryIcon } from '../categories/CategoryIcon.jsx';
import { ProgressBar } from '../ui/Misc.jsx';

export function CategorySummary({ rows, limit, showAllLink = false }) {
  const visible = limit ? rows.slice(0, limit) : rows;
  const hasSpending = rows.some((row) => row.total > 0);

  if (!hasSpending) {
    return (
      <p className="px-4 py-6 text-center text-sm text-text-muted sm:px-5">
        No spending recorded yet.
      </p>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-border">
        {visible.map((row) => (
          <li key={row.id} className="px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2.5">
              <CategoryIcon category={row} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-medium text-text">{row.name}</p>
                  <p className="shrink-0 text-sm font-semibold text-text tabular">
                    {formatCurrency(row.total)}
                  </p>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <ProgressBar
                    value={row.percent}
                    color={row.color}
                    label={`${row.name} share of spending`}
                    className="flex-1"
                  />
                  <span className="w-9 shrink-0 text-right text-xs text-text-muted tabular">
                    {formatPercent(row.percent)}
                  </span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {showAllLink ? (
        <Link
          to="/analytics"
          className="flex items-center justify-between border-t border-border px-4 py-2.5 text-sm font-medium text-primary hover:bg-surface-hover sm:px-5"
        >
          See full breakdown
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}