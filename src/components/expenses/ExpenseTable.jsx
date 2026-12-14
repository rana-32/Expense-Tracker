import { toDisplayDate } from '../../lib/date.js';
import { formatCurrency } from '../../lib/format.js';
import { CategoryIcon } from '../categories/CategoryIcon.jsx';
import { RowActions } from '../ui/RowActions.jsx';

export function ExpenseTable({ expenses, categories, onEdit, onDelete }) {
  const categoryMap = new Map(categories.map((category) => [category.id, category]));

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[36rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-border text-xs font-medium uppercase tracking-wide text-text-subtle">
              <th scope="col" className="px-5 py-2 font-medium">Date</th>
              <th scope="col" className="px-3 py-2 font-medium">Category</th>
              <th scope="col" className="px-3 py-2 font-medium">Description</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
              <th scope="col" className="px-5 py-2 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => {
              const category = categoryMap.get(expense.categoryId) || {
                name: 'Uncategorized',
                color: '#7C8296',
                icon: 'ellipsis',
              };
              return (
                <tr
                  key={expense.id}
                  className="group border-b border-border last:border-0 hover:bg-surface-hover"
                >
                  <td className="whitespace-nowrap px-5 py-2.5 text-sm text-text-muted tabular">
                    {toDisplayDate(expense.date)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <CategoryIcon category={category} size="sm" />
                      <span className="text-sm font-medium text-text">{category.name}</span>
                    </span>
                  </td>
                  <td className="max-w-[280px] px-3 py-2.5">
                    <span className="block truncate text-sm text-text-muted" title={expense.note || undefined}>
                      {expense.note || <span className="text-text-subtle">No note</span>}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-semibold text-text tabular">
                    {formatCurrency(expense.amount)}
                  </td>
                  <td className="px-5 py-2.5">
                    <RowActions
                      onEdit={() => onEdit(expense)}
                      onDelete={() => onDelete(expense)}
                      editLabel="Edit expense"
                      deleteLabel="Delete expense"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-border md:hidden">
        {expenses.map((expense) => {
          const category = categoryMap.get(expense.categoryId) || {
            name: 'Uncategorized',
            color: '#7C8296',
            icon: 'ellipsis',
          };
          return (
            <li key={expense.id} className="px-4 py-3">
              <div className="flex items-start gap-2.5">
                <CategoryIcon category={category} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-text">
                      {expense.note || category.name}
                    </p>
                    <p className="shrink-0 text-sm font-semibold text-text tabular">
                      {formatCurrency(expense.amount)}
                    </p>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-text-muted">
                      {category.name} · {toDisplayDate(expense.date)}
                    </p>
                    <RowActions
                      onEdit={() => onEdit(expense)}
                      onDelete={() => onDelete(expense)}
                      editLabel="Edit expense"
                      deleteLabel="Delete expense"
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function IncomeTable({ records, onEdit, onDelete }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-border text-xs font-medium uppercase tracking-wide text-text-subtle">
              <th scope="col" className="px-5 py-2 font-medium">Date</th>
              <th scope="col" className="px-3 py-2 font-medium">Description</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
              <th scope="col" className="px-5 py-2 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr
                key={record.id}
                className="border-b border-border last:border-0 hover:bg-surface-hover"
              >
                <td className="whitespace-nowrap px-5 py-2.5 text-sm text-text-muted tabular">
                  {toDisplayDate(record.date)}
                </td>
                <td className="max-w-[360px] px-3 py-2.5">
                  <span className="block truncate text-sm text-text-muted" title={record.note || undefined}>
                    {record.note || <span className="text-text-subtle">No note</span>}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-semibold text-success tabular">
                  {formatCurrency(record.amount, { showSign: true })}
                </td>
                <td className="px-5 py-2.5">
                  <RowActions
                    onEdit={() => onEdit(record)}
                    onDelete={() => onDelete(record)}
                    editLabel="Edit money received"
                    deleteLabel="Delete money received"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {records.map((record) => (
          <li key={record.id} className="px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 truncate text-sm font-medium text-text">
                {record.note || 'Money received'}
              </p>
              <p className="shrink-0 text-sm font-semibold text-success tabular">
                {formatCurrency(record.amount, { showSign: true })}
              </p>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <p className="text-xs text-text-muted">{toDisplayDate(record.date)}</p>
              <RowActions
                onEdit={() => onEdit(record)}
                onDelete={() => onDelete(record)}
                editLabel="Edit money received"
                deleteLabel="Delete money received"
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}