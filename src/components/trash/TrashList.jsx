import { RotateCcw, Trash2 } from 'lucide-react';
import { Badge, ProgressBar } from '../ui/Misc.jsx';
import { IconButton } from '../ui/Button.jsx';
import { toDisplayDate } from '../../lib/date.js';
import {
  daysRemaining,
  trashEntryAmount,
  trashEntryDetail,
  trashEntryTitle,
  TRASH_KIND_LABELS,
  TRASH_RETENTION_DAYS,
} from '../../lib/trash.js';

const KIND_TONES = {
  expense: 'danger',
  income: 'success',
  debt: 'warning',
  lending: 'primary',
};

export function TrashList({ entries, onRestore, onDeleteForever }) {
  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const days = daysRemaining(entry);
        const urgent = days <= 2;
        const deletedDate = entry.deletedAt ? toDisplayDate(entry.deletedAt.slice(0, 10)) : '—';
        const progress = (days / TRASH_RETENTION_DAYS) * 100;

        return (
          <li key={entry.id} className="px-4 py-3 sm:px-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={KIND_TONES[entry.kind] || 'neutral'}>
                    {TRASH_KIND_LABELS[entry.kind] || 'Record'}
                  </Badge>
                  <p className="min-w-0 truncate text-sm font-semibold text-text">
                    {trashEntryTitle(entry)}
                  </p>
                  <span className="text-sm font-semibold text-text tabular">
                    {trashEntryAmount(entry)}
                  </span>
                </div>

                <p className="mt-1 truncate text-xs text-text-muted">{trashEntryDetail(entry)}</p>

                <div className="mt-2 flex items-center gap-2">
                  <ProgressBar
                    value={progress}
                    color={urgent ? 'var(--color-danger)' : 'var(--color-warning)'}
                    label="Time left before permanent deletion"
                    className="max-w-[160px]"
                    minVisible={days > 0 ? 2 : 0}
                  />
                  <span
                    className={[
                      'text-xs font-medium tabular',
                      urgent ? 'text-danger' : 'text-text-muted',
                    ].join(' ')}
                  >
                    {days === 0
                      ? 'Deleting soon'
                      : `${days} ${days === 1 ? 'day' : 'days'} left`}
                  </span>
                </div>

                <p className="mt-0.5 text-xs text-text-subtle">Deleted {deletedDate}</p>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <IconButton
                  label="Restore"
                  size="icon-sm"
                  onClick={() => onRestore(entry)}
                  className="hover:bg-success-soft hover:text-success"
                >
                  <RotateCcw size={14} />
                </IconButton>
                <IconButton
                  label="Delete permanently"
                  size="icon-sm"
                  onClick={() => onDeleteForever(entry)}
                  className="hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
