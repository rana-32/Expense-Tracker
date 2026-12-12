import { Search, X, SlidersHorizontal } from 'lucide-react';
import { useId } from 'react';
import { Input, Select } from '../ui/Field.jsx';
import { Button } from '../ui/Button.jsx';

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
];

export function ExpenseFilters({
  filters,
  onChange,
  categories,
  resultCount,
  totalCount,
  onReset,
}) {
  const uid = useId();
  const hasFilters =
    filters.query !== '' ||
    filters.categoryIds.length > 0 ||
    filters.from !== '' ||
    filters.to !== '' ||
    filters.minAmount !== '' ||
    filters.maxAmount !== '';

  const set = (patch) => onChange({ ...filters, ...patch });

  const toggleCategory = (id) => {
    const exists = filters.categoryIds.includes(id);
    set({
      categoryIds: exists
        ? filters.categoryIds.filter((value) => value !== id)
        : [...filters.categoryIds, id],
    });
  };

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
            placeholder="Search notes or categories"
            aria-label="Search expenses"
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
            aria-label="Sort expenses"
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

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-xs font-medium text-text-muted">
          <SlidersHorizontal size={12} aria-hidden="true" />
          Category
        </span>
        <button
          type="button"
          onClick={() => set({ categoryIds: [] })}
          className={[
            'rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
            filters.categoryIds.length === 0
              ? 'border-primary/30 bg-primary-soft text-primary'
              : 'border-border text-text-muted hover:bg-surface-hover',
          ].join(' ')}
        >
          All
        </button>
        {categories.map((category) => {
          const active = filters.categoryIds.includes(category.id);
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => toggleCategory(category.id)}
              aria-pressed={active}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
                active
                  ? 'border-border-strong bg-surface-hover text-text'
                  : 'border-border text-text-muted hover:bg-surface-hover',
              ].join(' ')}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: category.color }}
                aria-hidden="true"
              />
              {category.name}
            </button>
          );
        })}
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
            ? `${totalCount} ${totalCount === 1 ? 'expense' : 'expenses'}`
            : `${resultCount} of ${totalCount} expenses match`}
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

export { SORT_OPTIONS };