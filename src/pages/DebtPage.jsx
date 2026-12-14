import { useMemo, useState } from 'react';
import { HandCoins, Plus, SearchX } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import { useDebouncedValue } from '../hooks/useMediaQuery.js';
import {
  computeDebtTotals,
  filterDebtRows,
  groupByPerson,
  KIND_LABELS,
  sortDebtRows,
  summarizeRecords,
} from '../lib/debt.js';
import { formatCurrency } from '../lib/format.js';
import { toDisplayDate } from '../lib/date.js';
import {
  deleteDebtRecord,
  deleteDebtPayment,
} from '../store/trackerStore.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import { Pagination, Tabs } from '../components/ui/Misc.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { NetBalanceCard } from '../components/debt/NetBalanceCard.jsx';
import { DebtSummaryCards } from '../components/debt/DebtSummaryCards.jsx';
import { DebtFilters } from '../components/debt/DebtFilters.jsx';
import { DebtTable } from '../components/debt/DebtTable.jsx';
import { DebtFormModal } from '../components/debt/DebtFormModal.jsx';
import { PaymentModal } from '../components/debt/PaymentModal.jsx';
import { PersonDetailModal } from '../components/debt/PersonDetailModal.jsx';
import { DebtPeopleList } from '../components/debt/DebtPeopleList.jsx';

const PAGE_SIZE_DEFAULT = 10;

function initialFilters() {
  return {
    query: '',
    status: 'all',
    from: '',
    to: '',
    sort: 'outstanding-desc',
    pageSize: PAGE_SIZE_DEFAULT,
    page: 1,
  };
}

export function DebtPage() {
  const state = useTracker();
  const toast = useToast();

  const [kind, setKind] = useState('debt');
  const [filters, setFilters] = useState(initialFilters);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [defaultPerson, setDefaultPerson] = useState('');

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentRecord, setPaymentRecord] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);

  const [person, setPerson] = useState(null);
  const [personOpen, setPersonOpen] = useState(false);

  const [deletingRecord, setDeletingRecord] = useState(null);
  const [deletingPayment, setDeletingPayment] = useState(null);
  const [busy, setBusy] = useState(false);

  const debouncedQuery = useDebouncedValue(filters.query, 250);
  const labels = KIND_LABELS[kind];

  const totals = useMemo(
    () => computeDebtTotals(state.debts, state.lendings, state.debtPayments),
    [state.debts, state.lendings, state.debtPayments]
  );

  const allRows = useMemo(() => {
    const source = kind === 'debt' ? state.debts : state.lendings;
    return summarizeRecords(source, state.debtPayments);
  }, [kind, state.debts, state.lendings, state.debtPayments]);

  const people = useMemo(() => groupByPerson(allRows), [allRows]);

  const filtered = useMemo(() => {
    const matches = filterDebtRows(allRows, { ...filters, query: debouncedQuery });
    return sortDebtRows(matches, filters.sort);
  }, [allRows, filters, debouncedQuery]);

  const visibleTotal = useMemo(
    () => filtered.reduce((total, row) => total + row.remaining, 0),
    [filtered]
  );

  const page = useMemo(() => {
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));
    const safePage = Math.min(Math.max(1, filters.page), totalPages);
    const start = (safePage - 1) * filters.pageSize;
    return {
      items: filtered.slice(start, start + filters.pageSize),
      page: safePage,
      totalPages,
      total,
      start,
      end: Math.min(start + filters.pageSize, total),
    };
  }, [filtered, filters.page, filters.pageSize]);

  const personRecords = useMemo(() => {
    if (!person) return [];
    return allRows.filter((row) => row.person.trim().toLowerCase() === person.trim().toLowerCase());
  }, [allRows, person]);

  const resetFilters = () => setFilters(initialFilters());

  const openAdd = () => {
    setEditingRecord(null);
    setDefaultPerson('');
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRecord(row);
    setDefaultPerson('');
    setFormOpen(true);
  };

  const openPayment = (row) => {
    setEditingPayment(null);
    setPaymentRecord(row);
    setPaymentOpen(true);
  };

  const openEditPayment = (record, payment) => {
    setPaymentRecord(record);
    setEditingPayment(payment);
    setPaymentOpen(true);
  };

  const openPerson = (name) => {
    setPerson(name);
    setPersonOpen(true);
  };

  const confirmDeleteRecord = () => {
    if (!deletingRecord) return;
    setBusy(true);
    try {
      const result = deleteDebtRecord(kind, deletingRecord.id);
      toast.success(
        result.removedPayments > 0
          ? `Record deleted along with ${result.removedPayments} payment${result.removedPayments === 1 ? '' : 's'}.`
          : 'Record deleted.'
      );
      setDeletingRecord(null);
    } catch {
      toast.error('Could not delete the record. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeletePayment = () => {
    if (!deletingPayment) return;
    setBusy(true);
    try {
      deleteDebtPayment(deletingPayment.id);
      toast.success('Payment deleted. The balance was updated.');
      setDeletingPayment(null);
    } catch {
      toast.error('Could not delete the payment. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const switchKind = (next) => {
    setKind(next);
    setFilters(initialFilters());
  };

  const hasAnyRecords = kind === 'debt' ? state.debts.length > 0 : state.lendings.length > 0;

  return (
    <>
      <PageHeader
        title="Debt & Lending"
        description="Money you owe and money others owe you — kept apart from your expenses."
        actions={
          <Button onClick={openAdd}>
            <Plus size={15} aria-hidden="true" />
            {kind === 'debt' ? 'Add money I owe' : 'Add money I lent'}
          </Button>
        }
      />

      <div className="mb-3">
        <Tabs
          ariaLabel="Debt or lending"
          value={kind}
          onChange={switchKind}
          tabs={[
            { value: 'debt', label: KIND_LABELS.debt.tabLabel },
            { value: 'lending', label: KIND_LABELS.lending.tabLabel },
          ]}
        />
      </div>

      <div className="mb-3">
        <NetBalanceCard totals={totals} />
      </div>

      <DebtSummaryCards totals={totals} kind={kind} />

      {hasAnyRecords ? (
        <div className="grid grid-cols-1 gap-2.5 sm:gap-3 2xl:grid-cols-4">
          <div className="min-w-0 2xl:col-span-3">
            <Card className="overflow-hidden">
              <DebtFilters
                filters={{ ...filters, query: debouncedQuery }}
                onChange={(next) => setFilters(next)}
                resultCount={filtered.length}
                totalCount={allRows.length}
                onReset={resetFilters}
                personLabel={labels.personLabel}
              />

              <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-muted px-4 py-2 sm:px-5">
                <span className="text-xs font-medium text-text-muted">Total remaining for this view</span>
                <span className="text-sm font-semibold text-text tabular">
                  {formatCurrency(visibleTotal)}
                </span>
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No records match these filters"
                  description="Try a different name, status, or date range."
                  action={
                    <Button variant="secondary" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <>
                  <DebtTable
                    rows={page.items}
                    kind={kind}
                    onOpenPerson={openPerson}
                    onPay={openPayment}
                    onEdit={openEdit}
                    onDelete={setDeletingRecord}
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
            </Card>
          </div>

          <DebtPeopleList people={people} kind={kind} onOpenPerson={openPerson} />
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={HandCoins}
            title={kind === 'debt' ? 'No money owed yet' : 'No money lent yet'}
            description={
              kind === 'debt'
                ? 'Record money you borrow so you can track what is left to repay.'
                : 'Record money you lend so you can track what you should get back.'
            }
            action={
              <Button onClick={openAdd}>
                <Plus size={15} aria-hidden="true" />
                {kind === 'debt' ? 'Add money I owe' : 'Add money I lent'}
              </Button>
            }
          />
        </Card>
      )}

      <DebtFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingRecord(null);
        }}
        kind={kind}
        record={editingRecord}
        defaultPerson={defaultPerson}
      />

      <PaymentModal
        open={paymentOpen}
        onClose={() => {
          setPaymentOpen(false);
          setPaymentRecord(null);
          setEditingPayment(null);
        }}
        kind={kind}
        record={paymentRecord}
        payment={editingPayment}
        payments={state.debtPayments}
      />

      <PersonDetailModal
        open={personOpen}
        onClose={() => {
          setPersonOpen(false);
          setPerson(null);
        }}
        person={person}
        kind={kind}
        records={personRecords}
        payments={state.debtPayments}
        onAddPayment={(row) => {
          setPersonOpen(false);
          openPayment(row);
        }}
        onEditPayment={openEditPayment}
        onDeletePayment={setDeletingPayment}
        onAddRecord={() => {
          setPersonOpen(false);
          setEditingRecord(null);
          setDefaultPerson(person);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={confirmDeleteRecord}
        title={`Delete this ${labels.noun}?`}
        busy={busy}
        confirmLabel="Delete record"
        body={
          deletingRecord ? (
            <>
              <span className="font-semibold text-text">
                {formatCurrency(deletingRecord.amount)}
              </span>{' '}
              for {deletingRecord.person} from {toDisplayDate(deletingRecord.date)} will be moved to
              Trash
              {deletingRecord.paymentCount > 0
                ? `, along with ${deletingRecord.paymentCount} payment${
                    deletingRecord.paymentCount === 1 ? '' : 's'
                  },`
                : ''}{' '}
              and removed automatically after 10 days.
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={Boolean(deletingPayment)}
        onClose={() => setDeletingPayment(null)}
        onConfirm={confirmDeletePayment}
        title="Delete this payment?"
        busy={busy}
        confirmLabel="Delete payment"
        body={
          deletingPayment ? (
            <>
              A payment of{' '}
              <span className="font-semibold text-text">{formatCurrency(deletingPayment.amount)}</span>{' '}
              on {toDisplayDate(deletingPayment.date)} will be removed and the balance will go back up.
            </>
          ) : null
        }
      />
    </>
  );
}