import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import {
  emptyTrash,
  purgeTrashEntry,
  restoreTrashEntry,
} from '../store/trackerStore.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { TrashList } from '../components/trash/TrashList.jsx';
import { trashEntryTitle } from '../lib/trash.js';

export function TrashPage() {
  const { trash } = useTracker();
  const toast = useToast();

  const [restoring, setRestoring] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [busy, setBusy] = useState(false);

  const hasEntries = trash.length > 0;

  const handleRestore = (entry) => {
    setRestoring(entry);
  };

  const confirmRestore = () => {
    if (!restoring) return;
    setBusy(true);
    try {
      restoreTrashEntry(restoring.id);
      toast.success('Record restored.');
      setRestoring(null);
    } catch {
      toast.error('Could not restore the record. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteForever = () => {
    if (!deleting) return;
    setBusy(true);
    try {
      purgeTrashEntry(deleting.id);
      toast.success('Record permanently deleted.');
      setDeleting(null);
    } catch {
      toast.error('Could not delete the record. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const confirmEmpty = () => {
    setBusy(true);
    try {
      emptyTrash();
      toast.success('Trash emptied.');
      setClearing(false);
    } catch {
      toast.error('Could not empty the trash. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Recently deleted"
        description="Deleted records are kept for 10 days, then removed automatically."
        actions={
          hasEntries ? (
            <Button variant="danger-soft" onClick={() => setClearing(true)}>
              <Trash2 size={15} aria-hidden="true" />
              Empty trash
            </Button>
          ) : null
        }
      />

      <Card>
        {hasEntries ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-muted px-4 py-2 sm:px-5">
              <span className="text-xs font-medium text-text-muted">
                {trash.length} {trash.length === 1 ? 'item' : 'items'}
              </span>
              <span className="text-xs text-text-muted">Auto-deleted after 10 days</span>
            </div>
            <TrashList
              entries={trash}
              onRestore={handleRestore}
              onDeleteForever={(entry) => setDeleting(entry)}
            />
          </>
        ) : (
          <EmptyState
            icon={Trash2}
            title="Trash is empty"
            description="Records you delete will appear here for 10 days before they are removed for good."
          />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(restoring)}
        onClose={() => setRestoring(null)}
        onConfirm={confirmRestore}
        title="Restore this record?"
        tone="primary"
        confirmLabel="Restore"
        busy={busy}
        body={
          restoring ? (
            <>
              <span className="font-semibold text-text">{trashEntryTitle(restoring)}</span> will be
              moved back into your records.
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDeleteForever}
        title="Delete permanently?"
        confirmLabel="Delete forever"
        busy={busy}
        body={
          deleting ? (
            <>
              <span className="font-semibold text-text">{trashEntryTitle(deleting)}</span> will be
              removed for good. This cannot be undone.
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        onConfirm={confirmEmpty}
        title="Empty the trash?"
        confirmLabel="Empty trash"
        busy={busy}
        body={`All ${trash.length} ${trash.length === 1 ? 'record' : 'records'} will be permanently removed. This cannot be undone.`}
      />
    </>
  );
}
