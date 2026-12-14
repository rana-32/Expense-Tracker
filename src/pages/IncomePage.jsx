import { useMemo, useState } from 'react';
import { Plus, SearchX, Wallet } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import { useDebouncedValue } from '../hooks/useMediaQuery.js';
import { filterIncomes, paginate, sortRecords, sumAmounts } from '../lib/analytics.js';
import { formatCurrency } from '../lib/format.js';
import { deleteIncome } from '../store/trackerStore.js';
import { toDisplayDate } from '../lib/date.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import { Pagination } from '../components/ui/Misc.jsx';
import { IncomeFilters } from '../components/income/IncomeFilters.jsx';
import { IncomeTable } from '../components/expenses/ExpenseTable.jsx';
import { IncomeFormModal } from '../components/income/IncomeFormModal.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const initialFilters = {
  query: '',
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
  sort: 'date-desc',
  pageSize: 10,
  page: 1,
};

export function IncomePage() {
  const state = useTracker();
  const toast = useToast();
  const [filters, setFilters] = useState(initialFilters);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const debouncedQuery = useDebouncedValue(filters.query, 250);

  const filtered = useMemo(() => {
    const matches = filterIncomes(state.incomes, { ...filters, query: debouncedQuery });
    return sortRecords(matches, filters.sort);
  }, [state.incomes, filters, debouncedQuery]);

  const filteredTotal = useMemo(() => sumAmounts(filtered), [filtered]);
  const totalReceived = useMemo(() => sumAmounts(state.incomes), [state.incomes]);
  const page = paginate(filtered, filters.page, filters.pageSize);

  const handleConfirmDelete = () => {
    if (!deleting) return;
    setBusy(true);
    try {
      deleteIncome(deleting.id);
      toast.success('Record deleted.');
      setDeleting(null);
    } catch {
      toast.error('Could not delete the record. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const hasAnyRecords = state.incomes.length > 0;

  return (
    <>
      <PageHeader
        title="Money Received"
        description="Every amount your family sent you, recorded separately."
        actions={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={15} aria-hidden="true" />
            Add money received
          </Button>
        }
      />

      {hasAnyRecords ? (
        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:gap-3">
          <div className="rounded-card border border-border bg-surface px-4 py-3 shadow-card">
            <p className="text-xs font-medium text-text-muted">Total received</p>
            <p className="mt-0.5 text-lg font-semibold text-success tabular">
              {formatCurrency(totalReceived)}
            </p>
          </div>
          <div className="rounded-card border border-border bg-surface px-4 py-3 shadow-card">
            <p className="text-xs font-medium text-text-muted">Current view total</p>
            <p className="mt-0.5 text-lg font-semibold text-text tabular">
              {formatCurrency(filteredTotal)}
            </p>
          </div>
        </div>
      ) : null}

      <Card>
        {hasAnyRecords ? (
          <>
            <IncomeFilters
              filters={{ ...filters, query: debouncedQuery }}
              onChange={(next) => setFilters((current) => ({ ...current, ...next, page: next.page ?? 1 }))}
              resultCount={filtered.length}
              totalCount={state.incomes.length}
              onReset={() => setFilters(initialFilters)}
            />

            {filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No records match these filters"
                description="Try a different search or date range."
                action={
                  <Button variant="secondary" size="sm" onClick={() => setFilters(initialFilters)}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <>
                <IncomeTable
                  records={page.items}
                  onEdit={(record) => {
                    setEditing(record);
                    setFormOpen(true);
                  }}
                  onDelete={(record) => setDeleting(record)}
                />
                <Pagination
                  page={page.page}
                  totalPages={page.totalPages}
                  onPageChange={(next) => setFilters((current) => ({ ...current, page: next }))}
                  total={page.total}
                  start={page.start}
                  end={page.end}
                  label="records"
                />
              </>
            )}
          </>
        ) : (
          <EmptyState
            icon={Wallet}
            title="No money received yet"
            description="Record the first amount you received from home so your balance is accurate."
            action={
              <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
                <Plus size={15} aria-hidden="true" />
                Add money received
              </Button>
            }
          />
        )}
      </Card>

      <IncomeFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        record={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this record?"
        body={
          deleting ? (
            <>
              <span className="font-semibold text-text">{formatCurrency(deleting.amount)}</span> received
              on {toDisplayDate(deleting.date)} will be moved to Trash and removed automatically
              after 10 days.
            </>
          ) : null
        }
        confirmLabel="Delete record"
        busy={busy}
      />
    </>
  );
}