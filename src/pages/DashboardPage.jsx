import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronRight,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import {
  categoryTotals,
  computeTotals,
  highestCategory,
  monthlyComparison,
  monthlySeries,
} from '../lib/analytics.js';
import { formatCurrency, formatPercent } from '../lib/format.js';
import { monthLabel, todayISO } from '../lib/date.js';
import { computeDebtTotals } from '../lib/debt.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatCard } from '../components/dashboard/StatCard.jsx';
import { CategoryDonutChart, MonthlyBarChart } from '../components/dashboard/Charts.jsx';
import { RecentActivity } from '../components/dashboard/RecentActivity.jsx';
import { CategorySummary } from '../components/dashboard/CategorySummary.jsx';
import { DebtOverview } from '../components/dashboard/DebtOverview.jsx';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal.jsx';
import { IncomeFormModal } from '../components/income/IncomeFormModal.jsx';

export function DashboardPage() {
  const state = useTracker();
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [incomeOpen, setIncomeOpen] = useState(false);

  const totals = useMemo(() => computeTotals(state.expenses, state.incomes), [state.expenses, state.incomes]);
  const comparison = useMemo(() => monthlyComparison(state.expenses), [state.expenses]);
  const categoryRows = useMemo(
    () => categoryTotals(state.expenses, state.categories),
    [state.expenses, state.categories]
  );
  const top = useMemo(() => highestCategory(state.expenses, state.categories), [state.expenses, state.categories]);
  const months = useMemo(() => monthlySeries(state.expenses, 6), [state.expenses]);
  const debtTotals = useMemo(
    () => computeDebtTotals(state.debts, state.lendings, state.debtPayments),
    [state.debts, state.lendings, state.debtPayments]
  );

  const trend = useMemo(() => {
    if (comparison.previous === 0 && comparison.current === 0) return null;
    return {
      direction: comparison.delta > 0 ? 'up' : comparison.delta < 0 ? 'down' : 'flat',
      percent: comparison.percent,
    };
  }, [comparison]);

  const hasYearData = state.expenses.length > 0 || state.incomes.length > 0;
  const today = todayISO();

  return (
    <>
      <PageHeader
        title={`Overview`}
        description={`${monthLabel(today.slice(0, 7), { long: true })} at a glance.`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setIncomeOpen(true)}>
              <Wallet size={15} aria-hidden="true" />
              Add money received
            </Button>
            <Button onClick={() => setExpenseOpen(true)}>
              <Plus size={15} aria-hidden="true" />
              Add expense
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
        <StatCard
          label="Total received"
          value={formatCurrency(totals.received)}
          icon={Wallet}
          tone="success"
          hint={`${totals.incomeCount} ${totals.incomeCount === 1 ? 'deposit' : 'deposits'}`}
        />
        <StatCard
          label="Total expenses"
          value={formatCurrency(totals.spent)}
          icon={TrendingDown}
          tone="danger"
          trend={trend}
          hint={trend ? 'vs last month' : `${totals.expenseCount} records`}
        />
        <StatCard
          label="Remaining balance"
          value={formatCurrency(totals.balance)}
          icon={TrendingUp}
          tone={totals.balance < 0 ? 'danger' : 'primary'}
          negative={totals.balance < 0}
          emphasis
          hint={totals.balance < 0 ? 'Spending is above what you received' : 'Received minus spent'}
        />
        <StatCard
          label="Today's expenses"
          value={formatCurrency(totals.todaySpent)}
          icon={CalendarDays}
          tone={totals.todaySpent > 0 ? 'warning' : 'neutral'}
          hint={`Week ${formatCurrency(totals.weekSpent)}`}
        />
      </div>

      {totals.isOverBudget ? (
        <div className="mt-3 flex items-start gap-2 rounded-card border border-danger/30 bg-danger-soft px-3.5 py-2.5">
          <TrendingDown size={15} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <p className="text-sm text-danger">
            <span className="font-semibold">You are over your received total.</span> Expenses exceed
            money received by {formatCurrency(Math.abs(totals.balance))}. Add a record on Money Received
            if you received more.
          </p>
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-text">Monthly spending</h2>
              <p className="text-xs text-text-muted">Last 6 months</p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-primary hover:underline">
              Analytics
            </Link>
          </div>
          <div className="px-2 pb-3 sm:px-3">
            {hasYearData ? (
              <MonthlyBarChart data={months} />
            ) : (
              <div className="flex h-[190px] items-center justify-center px-4 text-center text-sm text-text-muted">
                Your monthly chart appears once you record an expense.
              </div>
            )}
          </div>
        </Card>

        <Card>
          <div className="px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold text-text">Where your money went</h2>
            <p className="text-xs text-text-muted">All time by category</p>
          </div>
          {totals.spent > 0 ? (
            <div className="relative px-2 pb-2">
              <CategoryDonutChart data={categoryRows} />
            </div>
          ) : (
            <div className="flex h-[220px] items-center justify-center px-4 text-center text-sm text-text-muted">
              No category spending yet.
            </div>
          )}
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <RecentActivity
            expenses={state.expenses}
            incomes={state.incomes}
            categories={state.categories}
          />
        </Card>

        <div className="space-y-2.5 sm:space-y-3 lg:col-span-2">
          {top ? (
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-warning" aria-hidden="true" />
                <p className="text-sm font-semibold text-text">Highest spending category</p>
              </div>
              <p className="mt-2 text-md font-semibold text-text">{top.name}</p>
              <p className="text-sm text-text-muted tabular">
                {formatCurrency(top.total)} · {formatPercent(top.percent)} of all spending
              </p>
              <Link
                to="/analytics"
                className="mt-2 inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
              >
                View analytics
                <ChevronRight size={12} aria-hidden="true" />
              </Link>
            </Card>
          ) : null}

          <Card>
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <h2 className="text-sm font-semibold text-text">Category summary</h2>
              <Link to="/expenses" className="text-xs font-medium text-primary hover:underline">
                Expenses
              </Link>
            </div>
            <CategorySummary rows={categoryRows} limit={4} />
          </Card>
        </div>
      </div>

      <div className="mt-3">
        <DebtOverview
          debts={state.debts}
          lendings={state.lendings}
          payments={state.debtPayments}
          totals={debtTotals}
        />
      </div>

      <ExpenseFormModal open={expenseOpen} onClose={() => setExpenseOpen(false)} />
      <IncomeFormModal open={incomeOpen} onClose={() => setIncomeOpen(false)} />
    </>
  );
}