import { useId } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { DEBT_SORT_OPTIONS, PAYMENT_STATUS } from '../../lib/debt.js';
import { Input, Select } from '../ui/Field.jsx';
import { Button } from '../ui/Button.jsx';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: PAYMENT_STATUS.pending, label: 'Pending' },
  { value: PAYMENT_STATUS.partial, label: 'Partially paid' },
  { value: PAYMENT_STATUS.paid, label: 'Paid' },
];

export function DebtFilters({ filters, onChange, resultCount, totalCount, onReset, personLabel }) {
  const uid = useId();
  const hasFilters =
    filters.query !== '' ||
    filters.status !== 'all' ||
    filters.from !== '' ||
    filters.to !== '';

  const set = (patch) => onChange({ ...filters, ...patch, page: 1 });

  return (
    <div className="space-y-2.5 border-b border-border px-4 py-3 sm:px-5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-subtle"
            aria-hidden="true"
          />
          <Input
            id={`${uid}-search`}
            value={filters.query}
            onChange={(event) => set({ query: event.target.value })}
            placeholder={`Search by ${personLabel.toLowerCase()} or note`}
            aria-label={`Search by ${personLabel.toLowerCase()}`}
            className="pl-8"
          />
          {filters.query ? (
            <button
              type="button"
              onClick={() => set({ query: '' })}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-subtle hover:bg-surface-hover hover:text-text"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:w-[22rem]">
          <Select
            value={filters.sort}
            onChange={(event) => set({ sort: event.target.value })}
            aria-label="Sort records"
          >
            {DEBT_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={filters.pageSize}
            onChange={(event) => onChange({ ...filters, pageSize: Number(event.target.value), page: 1 })}
            aria-label="Rows per page"
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-xs font-medium text-text-muted">
          <SlidersHorizontal size={12} aria-hidden="true" />
          Status
        </span>
        {STATUS_OPTIONS.map((option) => {
          const active = filters.status === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => set({ status: option.value })}
              aria-pressed={active}
              className={[
                'rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
                active
                  ? 'border-primary/30 bg-primary-soft text-primary'
                  : 'border-border text-text-muted hover:bg-surface-hover',
              ].join(' ')}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-from`} className="text-xs font-medium text-text-muted">
            From date
          </label>
          <Input
            id={`${uid}-from`}
            type="date"
            value={filters.from}
            onChange={(event) => set({ from: event.target.value })}
            max={filters.to || undefined}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-to`} className="text-xs font-medium text-text-muted">
            To date
          </label>
          <Input
            id={`${uid}-to`}
            type="date"
            value={filters.to}
            onChange={(event) => set({ to: event.target.value })}
            min={filters.from || undefined}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-text-muted tabular">
          {resultCount === totalCount
            ? `${totalCount} ${totalCount === 1 ? 'record' : 'records'}`
            : `${resultCount} of ${totalCount} records match`}
        </p>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={onReset}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}