export function Badge({ tone = 'neutral', children, className = '', icon: Icon }) {
  const tones = {
    neutral: 'bg-surface-muted text-text-muted border-border',
    primary: 'bg-primary-soft text-primary border-primary/25',
    success: 'bg-success-soft text-success border-success/25',
    danger: 'bg-danger-soft text-danger border-danger/25',
    warning: 'bg-warning-soft text-warning border-warning/30',
  };

  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium',
        tones[tone] || tones.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {Icon ? <Icon size={11} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function ProgressBar({ value, color, label, className = '', minVisible = 0 }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const width = clamped > 0 && clamped < minVisible ? minVisible : clamped;
  return (
    <div
      className={['h-1.5 w-full overflow-hidden rounded-full bg-surface-muted', className]
        .filter(Boolean)
        .join(' ')}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${width}%`, backgroundColor: color || 'var(--color-primary)' }}
      />
    </div>
  );
}

export function Tabs({ tabs, value, onChange, ariaLabel, className = '' }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        'inline-flex items-center gap-0.5 rounded-field border border-border bg-surface-muted p-0.5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={[
              'rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors',
              active
                ? 'bg-surface text-text shadow-card'
                : 'text-text-muted hover:text-text',
            ].join(' ')}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({ page, totalPages, onPageChange, total, start, end, label = 'records' }) {
  if (total === 0) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-border px-4 py-3 sm:flex-row sm:px-5">
      <p className="text-xs text-text-muted tabular">
        Showing {start + 1}–{end} of {total} {label}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-field border border-border-strong px-2.5 py-1 text-xs font-medium text-text transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="px-1 text-xs text-text-muted tabular" aria-current="page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-field border border-border-strong px-2.5 py-1 text-xs font-medium text-text transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}