import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Receipt, SearchX } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import { useDebouncedValue } from '../hooks/useMediaQuery.js';
import { filterExpenses, paginate, sortRecords, sumAmounts } from '../lib/analytics.js';
import { formatCurrency } from '../lib/format.js';
import { deleteExpense } from '../store/trackerStore.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import { Pagination } from '../components/ui/Misc.jsx';
import { ExpenseFilters } from '../components/expenses/ExpenseFilters.jsx';
import { ExpenseTable } from '../components/expenses/ExpenseTable.jsx';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { toDisplayDate } from '../lib/date.js';

const initialFilters = {
  query: '',
  categoryIds: [],
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
  sort: 'date-desc',
  pageSize: 10,
  page: 1,
};

export function ExpensesPage() {
  const state = useTracker();
  const toast = useToast();
  const [filters, setFilters] = useState(initialFilters);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const debouncedQuery = useDebouncedValue(filters.query, 250);

  const filtered = useMemo(() => {
    const matches = filterExpenses(
      state.expenses,
      { ...filters, query: debouncedQuery },
      state.categories
    );
    return sortRecords(matches, filters.sort);
  }, [state.expenses, state.categories, filters, debouncedQuery]);

  const filteredTotal = useMemo(() => sumAmounts(filtered), [filtered]);
  const page = paginate(filtered, filters.page, filters.pageSize);

  const handleFilters = (next) => {
    setFilters((current) => ({ ...current, ...next, page: next.page ?? 1 }));
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    setBusy(true);
    try {
      deleteExpense(deleting.id);
      toast.success('Expense deleted.');
      setDeleting(null);
    } catch {
      toast.error('Could not delete the expense. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const hasAnyRecords = state.expenses.length > 0;

  return (
    <>
      <PageHeader
        title="Expenses"
        description="Every amount you have spent, in one place."
        actions={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={15} aria-hidden="true" />
            Add expense
          </Button>
        }
      />

      <Card>
        {hasAnyRecords ? (
          <>
            <ExpenseFilters
              filters={{ ...filters, query: debouncedQuery }}
              onChange={handleFilters}
              categories={state.categories}
              resultCount={filtered.length}
              totalCount={state.expenses.length}
              onReset={() => setFilters(initialFilters)}
            />

            <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-muted px-4 py-2 sm:px-5">
              <span className="text-xs font-medium text-text-muted">Total for current view</span>
              <span className="text-sm font-semibold text-text tabular">
                {formatCurrency(filteredTotal)}
              </span>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No expenses match these filters"
                description="Try a different search, category, or date range."
                action={
                  <Button variant="secondary" size="sm" onClick={() => setFilters(initialFilters)}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <>
                <ExpenseTable
                  expenses={page.items}
                  categories={state.categories}
                  onEdit={(expense) => {
                    setEditing(expense);
                    setFormOpen(true);
                  }}
                  onDelete={(expense) => setDeleting(expense)}
                />
                <Pagination
                  page={page.page}
                  totalPages={page.totalPages}
                  onPageChange={(next) => setFilters((current) => ({ ...current, page: next }))}
                  total={page.total}
                  start={page.start}
                  end={page.end}
                  label="expenses"
                />
              </>
            )}
          </>
        ) : (
          <EmptyState
            icon={Receipt}
            title="No expenses yet"
            description="Add your first expense to start tracking where your money goes."
            action={
              <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
                <Plus size={15} aria-hidden="true" />
                Add expense
              </Button>
            }
          />
        )}
      </Card>

      <ExpenseFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        expense={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this expense?"
        body={
          deleting ? (
            <>
              <span className="font-semibold text-text">
                {formatCurrency(deleting.amount)}
              </span>{' '}
              on {toDisplayDate(deleting.date)} will be moved to Trash and removed automatically
              after 10 days.
            </>
          ) : null
        }
        confirmLabel="Delete expense"
        busy={busy}
      >
        {deleting?.note ? (
          <p className="flex items-start gap-1.5 rounded-field bg-surface-muted px-2.5 py-2 text-sm text-text-muted">
            <CheckCircle2 size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            {deleting.note}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}