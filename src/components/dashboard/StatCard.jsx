import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { formatCurrency, formatPercent } from '../../lib/format.js';

const TONES = {
  primary: { icon: 'bg-primary-soft text-primary', value: 'text-text' },
  success: { icon: 'bg-success-soft text-success', value: 'text-success' },
  danger: { icon: 'bg-danger-soft text-danger', value: 'text-danger' },
  warning: { icon: 'bg-warning-soft text-warning', value: 'text-text' },
  neutral: { icon: 'bg-surface-muted text-text-muted', value: 'text-text' },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
  hint,
  trend,
  negative = false,
  badge,
  emphasis = false,
}) {
  const colors = TONES[tone] || TONES.neutral;
  const TrendIcon = trend?.direction === 'up' ? ArrowUpRight : trend?.direction === 'down' ? ArrowDownRight : Minus;

  const accent = negative ? 'danger' : 'primary';
  const emphasisStyle = emphasis
    ? {
        backgroundImage: `linear-gradient(135deg, var(--color-${accent}-soft), var(--color-surface) 70%)`,
        borderColor: `color-mix(in oklch, var(--color-${accent}) 32%, transparent)`,
      }
    : undefined;

  return (
    <div
      style={emphasisStyle}
      className={[
        'rounded-card border p-4 transition-colors',
        emphasis ? 'shadow-card' : 'border-border bg-surface shadow-card hover:border-border-strong',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-text-muted">{label}</p>
        {Icon ? (
          <span
            className={[
              'flex h-7 w-7 items-center justify-center rounded-field',
              emphasis && !negative ? 'bg-primary text-primary-fg' : colors.icon,
            ].join(' ')}
            aria-hidden="true"
          >
            <Icon size={14} strokeWidth={2.2} />
          </span>
        ) : null}
      </div>

      <p
        className={[
          'mt-1.5 text-xl font-semibold tracking-tight tabular',
          emphasis && 'text-2xl',
          negative ? 'text-danger' : colors.value,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {value}
      </p>

      <div className="mt-1.5 flex min-h-[18px] flex-wrap items-center gap-x-1.5 gap-y-0.5">
        {trend ? (
          <span
            className={[
              'inline-flex items-center gap-0.5 text-xs font-medium tabular',
              trend.direction === 'up' ? 'text-danger' : trend.direction === 'down' ? 'text-success' : 'text-text-muted',
            ].join(' ')}
          >
            <TrendIcon size={12} aria-hidden="true" />
            {formatPercent(Math.abs(trend.percent || 0))}
          </span>
        ) : null}
        {hint ? <span className="text-xs text-text-muted">{hint}</span> : null}
        {badge ? <span className="ml-auto">{badge}</span> : null}
      </div>
    </div>
  );
}

export function CompactStat({ label, value, tone = 'text-text' }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-sm text-text-muted">{label}</span>
      <span className={['text-sm font-semibold tabular', tone].join(' ')}>
        {typeof value === 'number' ? formatCurrency(value) : value}
      </span>
    </div>
  );
}