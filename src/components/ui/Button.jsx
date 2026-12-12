const VARIANTS = {
  primary:
    'bg-primary text-primary-fg hover:bg-primary-hover border border-transparent shadow-card',
  secondary:
    'bg-surface text-text border border-border-strong hover:bg-surface-hover shadow-card',
  ghost: 'bg-transparent text-text-muted hover:bg-surface-hover hover:text-text border border-transparent',
  danger:
    'bg-danger text-white hover:bg-danger-hover border border-transparent shadow-card',
  'danger-soft':
    'bg-danger-soft text-danger border border-danger/30 hover:border-danger/60',
  success: 'bg-success text-white hover:opacity-90 border border-transparent shadow-card',
};

const SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5 rounded-field',
  md: 'h-9 px-3.5 text-base gap-2 rounded-field',
  lg: 'h-11 px-5 text-md gap-2 rounded-field',
  icon: 'h-9 w-9 justify-center rounded-field',
  'icon-sm': 'h-8 w-8 justify-center rounded-field',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  fullWidth = false,
  loading = false,
  ...props
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={[
        'inline-flex items-center font-medium transition-colors duration-150',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
        'select-none whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {loading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function IconButton({ label, size = 'icon', className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={[
        'inline-flex items-center justify-center text-text-muted transition-colors duration-150',
        'hover:bg-surface-hover hover:text-text',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
        SIZES[size] || SIZES.icon,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}