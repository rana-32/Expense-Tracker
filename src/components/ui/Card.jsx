export function Card({ className = '', children, as: Tag = 'div', ...props }) {
  return (
    <Tag
      {...props}
      className={['rounded-card border border-border bg-surface shadow-card', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, action, className = '' }) {
  return (
    <div
      className={[
        'flex items-start justify-between gap-4 border-b border-border px-4 py-3 sm:px-5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0">
        <h2 className="text-md font-semibold leading-tight text-text">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className = '', children }) {
  return <div className={['px-4 py-4 sm:px-5', className].filter(Boolean).join(' ')}>{children}</div>;
}