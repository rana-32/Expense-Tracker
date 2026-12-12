import { getCategoryIcon } from '../../lib/categories.js';

export function CategoryIcon({ category, size = 'md', className = '' }) {
  const Icon = getCategoryIcon(category?.icon);
  const sizes = {
    sm: { box: 'h-6 w-6', icon: 12 },
    md: { box: 'h-8 w-8', icon: 15 },
    lg: { box: 'h-10 w-10', icon: 18 },
  };
  const config = sizes[size] || sizes.md;
  const color = category?.color || '#7C8296';

  return (
    <span
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-full',
        config.box,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ backgroundColor: `${color}1f`, color }}
      aria-hidden="true"
    >
      <Icon size={config.icon} strokeWidth={2} />
    </span>
  );
}

export function CategoryDot({ color, className = '' }) {
  return (
    <span
      className={['inline-block h-2 w-2 shrink-0 rounded-full', className].filter(Boolean).join(' ')}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
  );
}