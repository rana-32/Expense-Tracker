import { useMemo, useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTracker } from '../../hooks/useTracker.js';
import { categoryUsageBreakdown, sumAmounts } from '../../lib/analytics.js';
import { formatCurrency } from '../../lib/format.js';
import { pickNextColor } from '../../lib/categories.js';
import { Button, IconButton } from '../ui/Button.jsx';
import { Badge } from '../ui/Misc.jsx';
import { CategoryIcon } from './CategoryIcon.jsx';
import { CategoryFormModal } from './CategoryFormModal.jsx';
import { DeleteCategoryDialog } from './DeleteCategoryDialog.jsx';

export function CategoryManager() {
  const state = useTracker();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = useMemo(() => {
    const breakdown = categoryUsageBreakdown(state.expenses, state.categories);
    return breakdown.map((category) => ({
      ...category,
      spent: sumAmounts(state.expenses.filter((expense) => expense.categoryId === category.id)),
    }));
  }, [state.expenses, state.categories]);

  const suggestedColor = useMemo(() => pickNextColor(state.categories), [state.categories]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-md font-semibold text-text">Categories</h2>
          <p className="text-sm text-text-muted">
            Defaults are protected. Add your own for anything else.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={14} aria-hidden="true" />
          New category
        </Button>
      </div>

      <ul className="divide-y divide-border">
        {rows.map((category) => (
          <li key={category.id} className="flex items-center gap-2.5 px-4 py-2.5 sm:px-5">
            <CategoryIcon category={category} size="md" />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-medium text-text">{category.name}</p>
                {category.isDefault ? (
                  <Badge tone="neutral" icon={Lock}>
                    Default
                  </Badge>
                ) : null}
              </div>
              <p className="truncate text-xs text-text-muted tabular">
                {category.usageCount} {category.usageCount === 1 ? 'expense' : 'expenses'} ·{' '}
                {formatCurrency(category.spent)}
              </p>
            </div>

            {category.isDefault ? (
              <span className="pr-1 text-xs text-text-subtle">Protected</span>
            ) : (
              <div className="flex items-center gap-0.5">
                <IconButton
                  label={`Edit ${category.name}`}
                  size="icon-sm"
                  onClick={() => {
                    setEditing(category);
                    setFormOpen(true);
                  }}
                >
                  <Pencil size={14} />
                </IconButton>
                <IconButton
                  label={`Delete ${category.name}`}
                  size="icon-sm"
                  onClick={() => setDeleting(category)}
                  disabled={state.categories.length <= 1}
                  className="hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            )}
          </li>
        ))}
      </ul>

      <CategoryFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        category={editing}
        categories={state.categories}
        suggestedColor={suggestedColor}
      />

      <DeleteCategoryDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        category={deleting}
        categories={state.categories}
        usageCount={deleting?.usageCount || 0}
        expensesTotal={deleting?.spent || 0}
      />
    </div>
  );
}