import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { Select } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { CategoryIcon } from './CategoryIcon.jsx';
import { deleteCategoryAndReassign, defaultReassignTarget } from '../../store/trackerStore.js';
import { formatCurrency } from '../../lib/format.js';

export function DeleteCategoryDialog({ open, onClose, category, categories, usageCount, expensesTotal }) {
  const toast = useToast();
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);

  const options = categories.filter((item) => item.id !== category?.id);

  useEffect(() => {
    if (!open || !category) return;
    setTargetId(defaultReassignTarget(category.id));
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  const confirm = () => {
    if (!category || !targetId) return;
    setBusy(true);
    try {
      const result = deleteCategoryAndReassign(category.id, targetId);
      toast.success(
        result.moved > 0
          ? `Category deleted. ${result.moved} ${result.moved === 1 ? 'expense' : 'expenses'} moved.`
          : 'Category deleted.'
      );
      onClose(true);
    } catch (error) {
      toast.error(error?.message || 'Could not delete the category.');
      setBusy(false);
    }
  };

  if (!category) return null;

  return (
    <Modal
      open={open}
      onClose={() => (busy ? null : onClose(false))}
      title={`Delete "${category.name}"?`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} disabled={busy} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={confirm}
            loading={busy}
            disabled={usageCount > 0 && !targetId}
            fullWidth
            className="sm:w-auto"
          >
            {usageCount > 0 ? 'Move & delete' : 'Delete category'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2.5 rounded-field border border-border bg-surface-muted px-2.5 py-2">
          <CategoryIcon category={category} size="sm" />
          <span className="text-sm font-medium text-text">{category.name}</span>
          {expensesTotal > 0 ? (
            <span className="ml-auto text-xs text-text-muted tabular">{formatCurrency(expensesTotal)}</span>
          ) : null}
        </div>

        {usageCount > 0 ? (
          <>
            <p className="text-sm text-text-muted">
              <span className="font-semibold text-text">
                {usageCount} {usageCount === 1 ? 'expense uses' : 'expenses use'}
              </span>{' '}
              this category. They will not be deleted. Choose where they should move.
            </p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reassign-target" className="text-sm font-medium text-text">
                Move expenses to
              </label>
              <Select
                id="reassign-target"
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
              >
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </Select>
            </div>
          </>
        ) : (
          <p className="text-sm text-text-muted">
            No expenses use this category, so nothing else changes.
          </p>
        )}
      </div>
    </Modal>
  );
}