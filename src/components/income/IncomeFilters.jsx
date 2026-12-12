import { Search, X } from 'lucide-react';
import { useId } from 'react';
import { Input, Select } from '../ui/Field.jsx';
import { Button } from '../ui/Button.jsx';
import { SORT_OPTIONS } from '../expenses/ExpenseFilters.jsx';

export function IncomeFilters({ filters, onChange, resultCount, totalCount, onReset }) {
  const uid = useId();
  const hasFilters =
    filters.query !== '' ||
    filters.from !== '' ||
    filters.to !== '' ||
    filters.minAmount !== '' ||
    filters.maxAmount !== '';

  const set = (patch) => onChange({ ...filters, ...patch });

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
            placeholder="Search notes"
            aria-label="Search money received"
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
        <div className="grid grid-cols-2 gap-2 sm:w-64">
          <Select
            value={filters.sort}
            onChange={(event) => set({ sort: event.target.value })}
            aria-label="Sort money received"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={filters.pageSize}
            onChange={(event) => set({ pageSize: Number(event.target.value), page: 1 })}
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-from`} className="text-xs font-medium text-text-muted">
            From date
          </label>
          <Input
            id={`${uid}-from`}
            type="date"
            value={filters.from}
            onChange={(event) => set({ from: event.target.value, page: 1 })}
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
            onChange={(event) => set({ to: event.target.value, page: 1 })}
            min={filters.from || undefined}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-min`} className="text-xs font-medium text-text-muted">
            Min amount
          </label>
          <Input
            id={`${uid}-min`}
            value={filters.minAmount}
            onChange={(event) => set({ minAmount: event.target.value, page: 1 })}
            placeholder="0"
            inputMode="decimal"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-max`} className="text-xs font-medium text-text-muted">
            Max amount
          </label>
          <Input
            id={`${uid}-max`}
            value={filters.maxAmount}
            onChange={(event) => set({ maxAmount: event.target.value, page: 1 })}
            placeholder="Any"
            inputMode="decimal"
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