import { useMemo, useState } from 'react';
import { ChartPie, Flame, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import {
  categoryTotals,
  computeTotals,
  dailySeries,
  highestCategory,
  monthlyComparison,
  monthlySeries,
} from '../lib/analytics.js';
import { formatCurrency, formatPercent } from '../lib/format.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Tabs } from '../components/ui/Misc.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import {
  CategoryDonutChart,
  MonthlyBarChart,
  SpendingLineChart,
  DonutCenter,
} from '../components/dashboard/Charts.jsx';
import { CategorySummary } from '../components/dashboard/CategorySummary.jsx';

export function AnalyticsPage() {
  const state = useTracker();
  const [monthWindow, setMonthWindow] = useState('6');
  const [dayWindow, setDayWindow] = useState('30');

  const totals = useMemo(() => computeTotals(state.expenses, state.incomes), [state.expenses, state.incomes]);
  const categoryRows = useMemo(
    () => categoryTotals(state.expenses, state.categories),
    [state.expenses, state.categories]
  );
  const top = useMemo(() => highestCategory(state.expenses, state.categories), [state.expenses, state.categories]);
  const months = useMemo(() => monthlySeries(state.expenses, Number(monthWindow)), [state.expenses, monthWindow]);
  const days = useMemo(() => dailySeries(state.expenses, Number(dayWindow)), [state.expenses, dayWindow]);
  const comparison = useMemo(() => monthlyComparison(state.expenses), [state.expenses]);

  const activeCategories = categoryRows.filter((row) => row.total > 0);
  const hasExpenses = state.expenses.length > 0;
  const averagePerExpense = hasExpenses ? totals.spent / state.expenses.length : 0;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Where your money goes, month by month."
      />

      {!hasExpenses ? (
        <Card>
          <EmptyState
            icon={ChartPie}
            title="No analytics yet"
            description="Add a few expenses and your charts will build themselves."
          />
        </Card>
      ) : (
        <>
          <div className="mb-2.5 grid grid-cols-1 gap-2.5 sm:mb-3 sm:gap-3 lg:grid-cols-3">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-text-muted">Financial overview</p>
                <Wallet size={14} className="text-success" aria-hidden="true" />
              </div>
              <dl className="mt-2 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-sm text-text-muted">Received</dt>
                  <dd className="text-sm font-semibold text-success tabular">
                    {formatCurrency(totals.received)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-sm text-text-muted">Spent</dt>
                  <dd className="text-sm font-semibold text-text tabular">
                    {formatCurrency(totals.spent)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-t border-border pt-1.5">
                  <dt className="text-sm font-medium text-text">Remaining</dt>
                  <dd
                    className={[
                      'text-md font-semibold tabular',
                      totals.balance < 0 ? 'text-danger' : 'text-text',
                    ].join(' ')}
                  >
                    {formatCurrency(totals.balance)}
                  </dd>
                </div>
              </dl>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-text-muted">This month vs last</p>
                {comparison.delta > 0 ? (
                  <TrendingUp size={14} className="text-danger" aria-hidden="true" />
                ) : (
                  <TrendingDown size={14} className="text-success" aria-hidden="true" />
                )}
              </div>
              <p className="mt-2 text-xl font-semibold tracking-tight text-text tabular">
                {formatCurrency(comparison.current)}
              </p>
              <p className="mt-0.5 text-xs text-text-muted tabular">
                {comparison.previous === 0
                  ? 'No spending last month'
                  : `${comparison.delta >= 0 ? '+' : ''}${formatCurrency(comparison.delta)} vs ${formatCurrency(comparison.previous)}`}
              </p>
              <p className="mt-2 text-xs text-text-muted">
                Average per expense{' '}
                <span className="font-semibold text-text">{formatCurrency(averagePerExpense)}</span>
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-text-muted">Highest spending category</p>
                <Flame size={14} className="text-warning" aria-hidden="true" />
              </div>
              {top ? (
                <>
                  <p className="mt-2 text-md font-semibold text-text">{top.name}</p>
                  <p className="mt-0.5 text-sm text-text-muted tabular">
                    {formatCurrency(top.total)} · {formatPercent(top.percent)} of spending
                  </p>
                  <p className="mt-2 text-xs text-text-muted tabular">
                    {top.count} {top.count === 1 ? 'expense' : 'expenses'}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-text-muted">No spending yet.</p>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-text">Category breakdown</h2>
                  <p className="text-xs text-text-muted">Share of all spending</p>
                </div>
              </div>
              <div className="relative px-2">
                <CategoryDonutChart data={categoryRows} height={240} innerRadius={64} outerRadius={94} />
                <DonutCenter total={totals.spent} />
              </div>
              <ul className="border-t border-border px-4 py-2 sm:px-5">
                {activeCategories.slice(0, 6).map((row) => (
                  <li key={row.id} className="flex items-center gap-2 py-1">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-text-muted">{row.name}</span>
                    <span className="text-xs text-text-muted tabular">{formatPercent(row.percent)}</span>
                    <span className="w-20 text-right text-sm font-medium text-text tabular">
                      {formatCurrency(row.total)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-text">Monthly expenses</h2>
                  <p className="text-xs text-text-muted">Compare month by month</p>
                </div>
                <Tabs
                  ariaLabel="Month window"
                  value={monthWindow}
                  onChange={setMonthWindow}
                  tabs={[
                    { value: '6', label: '6M' },
                    { value: '12', label: '12M' },
                  ]}
                />
              </div>
              <div className="px-2 pb-3 sm:px-3">
                <MonthlyBarChart data={months} height={260} />
              </div>
            </Card>
          </div>

          <Card className="mt-2.5 sm:mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-text">Spending trend</h2>
                <p className="text-xs text-text-muted">Daily totals</p>
              </div>
              <Tabs
                ariaLabel="Day window"
                value={dayWindow}
                onChange={setDayWindow}
                tabs={[
                  { value: '30', label: '30 days' },
                  { value: '90', label: '90 days' },
                ]}
              />
            </div>
            <div className="px-2 pb-3 sm:px-3">
              <SpendingLineChart data={days} height={230} />
            </div>
          </Card>

          <Card className="mt-2.5 sm:mt-3">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-text">Category summary</h2>
                <p className="text-xs text-text-muted">Amounts and share of total</p>
              </div>
              <span className="text-xs text-text-muted tabular">{formatCurrency(totals.spent)}</span>
            </div>
            <CategorySummary rows={categoryRows} />
          </Card>
        </>
      )}
    </>
  );
}