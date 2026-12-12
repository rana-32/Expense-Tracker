import { Badge } from '../ui/Misc.jsx';
import { STATUS_META } from '../../lib/debt.js';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function KindBadge({ kind }) {
  return kind === 'debt' ? (
    <Badge tone="danger">I owe</Badge>
  ) : (
    <Badge tone="success">Owed to me</Badge>
  );
}