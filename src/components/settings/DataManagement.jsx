import { useRef, useState } from 'react';
import { AlertTriangle, Download, Trash2, Upload } from 'lucide-react';
import { useTracker } from '../../hooks/useTracker.js';
import {
  buildBackupFilename,
  buildExportPayload,
  downloadJSON,
  parseImportPayload,
} from '../../lib/backup.js';
import { formatBytes } from '../../lib/format.js';
import { storageUsageBytes } from '../../lib/storage.js';
import { clearAllData, replaceAll } from '../../store/trackerStore.js';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';
import { useToast } from '../ui/Toast.jsx';
import { ProgressBar } from '../ui/Misc.jsx';

const QUOTA_BYTES = 5 * 1024 * 1024;

export function DataManagement() {
  const state = useTracker();
  const toast = useToast();
  const fileRef = useRef(null);
  const [pending, setPending] = useState(null);
  const [importing, setImporting] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearWord, setClearWord] = useState('');
  const [clearing, setClearing] = useState(false);

  const usage = storageUsageBytes();
  const usagePercent = Math.min(100, (usage / QUOTA_BYTES) * 100);

  const handleExport = () => {
    try {
      const payload = buildExportPayload({
        expenses: state.expenses,
        incomes: state.incomes,
        categories: state.categories,
        settings: state.settings,
        debts: state.debts,
        lendings: state.lendings,
        debtPayments: state.debtPayments,
      });
      downloadJSON(payload, buildBackupFilename());
      toast.success('Backup downloaded.');
    } catch {
      toast.error('Could not create the backup file.');
    }
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      toast.error('That file is too large to be a backup.');
      return;
    }

    let text;
    try {
      text = await file.text();
    } catch {
      toast.error('Could not read that file.');
      return;
    }

    const result = parseImportPayload(text, {
      expenses: state.expenses,
      settings: state.settings,
    });

    if (!result.ok) {
      toast.error(result.error, { duration: 7000 });
      return;
    }

    setPending(result);
  };

  const confirmImport = () => {
    if (!pending) return;
    setImporting(true);
    try {
      replaceAll(pending.data);
      const { counts, skipped } = pending;
      const debtCount = counts.debts + counts.lendings;
      toast.success(
        `Restored ${counts.expenses} expenses, ${counts.incomes} deposits, ${counts.categories} categories` +
          (debtCount > 0 ? `, ${debtCount} debt records` : '') +
          '.' +
          (skipped.total > 0 ? ` Skipped ${skipped.total} invalid records.` : '')
      );
      setPending(null);
    } catch {
      toast.error('Could not restore the backup. Your existing data was left unchanged.');
    } finally {
      setImporting(false);
    }
  };

  const confirmClear = () => {
    if (clearWord.trim().toUpperCase() !== 'DELETE') return;
    setClearing(true);
    try {
      clearAllData();
      toast.success('All data cleared.');
      setClearOpen(false);
      setClearWord('');
    } catch {
      toast.error('Could not clear the data. Please try again.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      <div className="divide-y divide-border">
        <div className="px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-text">Export backup</h3>
              <p className="mt-0.5 text-sm text-text-muted">
                Downloads every expense, deposit, category and setting as one JSON file.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExport}>
              <Download size={14} aria-hidden="true" />
              Export JSON
            </Button>
          </div>
        </div>

        <div className="px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-text">Import backup</h3>
              <p className="mt-0.5 text-sm text-text-muted">
                Restores a file you exported earlier. You will be asked before anything is replaced.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload size={14} aria-hidden="true" />
              Choose file
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFile}
              className="sr-only"
              aria-label="Choose a backup file to import"
            />
          </div>
        </div>

        <div className="px-4 py-3.5 sm:px-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-text">Storage used</h3>
            <span className="text-xs text-text-muted tabular">{formatBytes(usage)}</span>
          </div>
          <ProgressBar
            value={usagePercent}
            label="Browser storage used"
            className="mt-2"
            minVisible={1}
            color={usagePercent > 85 ? 'var(--color-danger)' : 'var(--color-primary)'}
          />
          <p className="mt-1.5 text-xs text-text-muted">
            {state.expenses.length} expenses · {state.incomes.length} deposits ·{' '}
            {state.categories.length} categories ·{' '}
            {state.debts.length + state.lendings.length} debt records
          </p>
        </div>

        <div className="px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-danger">Clear all data</h3>
              <p className="mt-0.5 text-sm text-text-muted">
                Removes every record and resets categories. This cannot be undone without a backup.
              </p>
            </div>
            <Button variant="danger-soft" size="sm" onClick={() => setClearOpen(true)}>
              <Trash2 size={14} aria-hidden="true" />
              Clear data
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(pending)}
        onClose={() => (importing ? null : setPending(null))}
        title="Replace your current data?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)} disabled={importing} fullWidth className="sm:w-auto">
              Cancel
            </Button>
            <Button onClick={confirmImport} loading={importing} fullWidth className="sm:w-auto">
              Import backup
            </Button>
          </>
        }
      >
        {pending ? (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">
              This backup contains:
            </p>
            <ul className="space-y-1 rounded-field border border-border bg-surface-muted px-3 py-2 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-text-muted">Expenses</span>
                <span className="font-semibold text-text tabular">{pending.counts.expenses}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-text-muted">Money received</span>
                <span className="font-semibold text-text tabular">{pending.counts.incomes}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-text-muted">Categories</span>
                <span className="font-semibold text-text tabular">{pending.counts.categories}</span>
              </li>
              {pending.counts.debts + pending.counts.lendings > 0 ? (
                <li className="flex justify-between gap-2">
                  <span className="text-text-muted">Debt & lending records</span>
                  <span className="font-semibold text-text tabular">
                    {pending.counts.debts + pending.counts.lendings}
                  </span>
                </li>
              ) : null}
              {pending.counts.debtPayments > 0 ? (
                <li className="flex justify-between gap-2">
                  <span className="text-text-muted">Debt payments</span>
                  <span className="font-semibold text-text tabular">{pending.counts.debtPayments}</span>
                </li>
              ) : null}
            </ul>

            {pending.skipped.total > 0 ? (
              <p className="flex items-start gap-1.5 text-xs text-warning">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                {pending.skipped.total} invalid{' '}
                {pending.skipped.total === 1 ? 'record was' : 'records were'} skipped.
              </p>
            ) : null}

            <p className="text-sm text-danger">
              Your current {state.expenses.length} expenses and {state.incomes.length} deposits will be
              replaced.
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={clearOpen}
        onClose={() => (clearing ? null : setClearOpen(false))}
        title="Clear all data?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearOpen(false)} disabled={clearing} fullWidth className="sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmClear}
              loading={clearing}
              disabled={clearWord.trim().toUpperCase() !== 'DELETE'}
              fullWidth
              className="sm:w-auto"
            >
              Clear everything
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-muted">
            Every expense, deposit, debt record and custom category will be deleted from this browser. Export a
            backup first if you might need this data.
          </p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="clear-confirm" className="text-sm font-medium text-text">
              Type DELETE to confirm
            </label>
            <Input
              id="clear-confirm"
              value={clearWord}
              onChange={(event) => setClearWord(event.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              data-autofocus
            />
          </div>
        </div>
      </Modal>
    </>
  );
}