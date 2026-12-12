import { ChevronRight, Users } from 'lucide-react';
import { KIND_LABELS } from '../../lib/debt.js';
import { formatCurrency } from '../../lib/format.js';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';

export function DebtPeopleList({ people, kind, onOpenPerson }) {
  const labels = KIND_LABELS[kind] || KIND_LABELS.debt;

  return (
    <Card className="h-fit">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text">Person-wise balance</h2>
        <Users size={14} className="text-text-subtle" aria-hidden="true" />
      </div>

      {people.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No people yet"
          description={`Add a ${labels.noun} record to see balances by person.`}
        />
      ) : (
        <ul className="divide-y divide-border">
          {people.slice(0, 8).map((group) => (
            <li key={group.key}>
              <button
                type="button"
                onClick={() => onOpenPerson(group.person)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left transition-colors hover:bg-surface-hover"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold uppercase text-primary">
                  {group.person.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text">{group.person}</span>
                  <span className="block truncate text-xs text-text-muted">
                    {group.records.length} {group.records.length === 1 ? 'record' : 'records'}
                    {group.pendingCount > 0 ? ` · ${group.pendingCount} pending` : ' · settled'}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold text-text tabular">
                    {formatCurrency(group.remaining)}
                  </span>
                  <span className="block text-xs text-text-muted">left</span>
                </span>
                <ChevronRight size={13} className="shrink-0 text-text-subtle" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {people.length > 8 ? (
        <p className="border-t border-border px-4 py-2 text-xs text-text-muted">
          Showing 8 of {people.length} people. Search to narrow the list.
        </p>
      ) : null}
    </Card>
  );
}