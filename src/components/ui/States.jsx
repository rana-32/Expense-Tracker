export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div
      className={['flex flex-col items-center justify-center px-4 py-12 text-center', className]
        .filter(Boolean)
        .join(' ')}
    >
      {Icon ? (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-text-subtle">
          <Icon size={19} aria-hidden="true" />
        </span>
      ) : null}
      <h3 className="text-md font-semibold text-text">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-xs text-sm leading-relaxed text-text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={['animate-pulse rounded bg-surface-muted', className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div className="divide-y divide-border" role="status" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <Skeleton
              key={columnIndex}
              className={[
                'h-3.5',
                columnIndex === 0 ? 'w-20' : columnIndex === columns - 1 ? 'w-14 ml-auto' : 'flex-1',
              ].join(' ')}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading summary">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-card border border-border bg-surface p-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-6 w-32" />
          <Skeleton className="mt-3 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}