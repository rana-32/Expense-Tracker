import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartColors } from '../../hooks/useChartColors.js';
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery.js';
import { formatAxisTick, formatCurrency, niceTicks } from '../../lib/format.js';
import { toDisplayDate } from '../../lib/date.js';

function ChartTooltip({ active, payload, label, colors }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-field border border-border bg-surface px-2.5 py-1.5 shadow-popover"
      style={{ fontSize: 12 }}
    >
      <p className="mb-0.5 font-medium text-text" style={{ color: colors.text }}>
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey || entry.name} className="tabular" style={{ color: colors.textMuted }}>
          <span
            className="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle"
            style={{ backgroundColor: entry.payload?.color || entry.color || colors.primary }}
          />
          {entry.name}: <span className="font-semibold" style={{ color: colors.text }}>{formatCurrency(entry.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function MonthlyBarChart({ data, height = 190 }) {
  const colors = useChartColors();
  const reduced = usePrefersReducedMotion();
  const maxValue = Math.max(...data.map((row) => row.total), 0);
  const ticks = niceTicks(maxValue, 4);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -12 }} barCategoryGap="28%">
        <CartesianGrid strokeDasharray="3 3" stroke={colors.border} vertical={false} />
        <XAxis
          dataKey="shortLabel"
          tick={{ fontSize: 11, fill: colors.textMuted }}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          tick={{ fontSize: 11, fill: colors.textMuted }}
          axisLine={false}
          tickLine={false}
          width={48}
          domain={[0, 'auto']}
          ticks={ticks}
          allowDecimals={false}
          tickFormatter={formatAxisTick}
        />
        <Tooltip
          content={<ChartTooltip colors={colors} />}
          cursor={{ fill: colors.border, opacity: 0.4 }}
        />
        <Bar
          dataKey="total"
          name="Spent"
          fill="var(--color-primary)"
          radius={[4, 4, 0, 0]}
          isAnimationActive={!reduced}
          maxBarSize={44}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryDonutChart({ data, height = 220, innerRadius = 58, outerRadius = 86 }) {
  const reduced = usePrefersReducedMotion();
  const filtered = data.filter((row) => row.total > 0);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={filtered}
          dataKey="total"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={2}
          stroke="none"
          isAnimationActive={!reduced}
        >
          {filtered.map((entry) => (
            <Cell key={entry.id} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip colors={{ text: 'var(--color-text)', textMuted: 'var(--color-text-muted)' }} />} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function SpendingLineChart({ data, height = 210 }) {
  const colors = useChartColors();
  const reduced = usePrefersReducedMotion();
  const maxValue = Math.max(...data.map((row) => row.total), 0);
  const ticks = niceTicks(maxValue, 4);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={colors.border} vertical={false} />
        <XAxis
          dataKey="key"
          tick={{ fontSize: 11, fill: colors.textMuted }}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
          tickFormatter={(value) => value.slice(8, 10)}
        />
        <YAxis
          tick={{ fontSize: 11, fill: colors.textMuted }}
          axisLine={false}
          tickLine={false}
          width={48}
          domain={[0, 'auto']}
          ticks={ticks}
          allowDecimals={false}
          tickFormatter={formatAxisTick}
        />
        <Tooltip
          content={<ChartTooltip colors={colors} />}
          labelFormatter={(value) => toDisplayDate(value)}
        />
        <Line
          type="monotone"
          dataKey="total"
          name="Spent"
          stroke="var(--color-primary)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 0 }}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutCenter({ total, label = 'Total spent' }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="text-md font-semibold text-text tabular">{formatCurrency(total)}</span>
    </div>
  );
}

export { ChartTooltip };