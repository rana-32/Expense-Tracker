import { Pencil, Trash2 } from 'lucide-react';
import { IconButton } from '../ui/Button.jsx';

export function RowActions({ onEdit, onDelete, editLabel = 'Edit', deleteLabel = 'Delete' }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconButton label={editLabel} size="icon-sm" onClick={onEdit}>
        <Pencil size={14} />
      </IconButton>
      <IconButton
        label={deleteLabel}
        size="icon-sm"
        onClick={onDelete}
        className="hover:bg-danger-soft hover:text-danger"
      >
        <Trash2 size={14} />
      </IconButton>
    </div>
  );
}