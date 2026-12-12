export function createId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to manual generation
  }
  const random = Math.random().toString(36).slice(2, 10);
  return `id-${Date.now().toString(36)}-${random}`;
}

export function resolveRecordId(candidate, seen) {
  const usable =
    typeof candidate === 'string' && candidate.trim() !== '' && !(seen && seen.has(candidate));
  if (usable) {
    if (seen) seen.add(candidate);
    return candidate;
  }
  let next = createId();
  while (seen && seen.has(next)) next = createId();
  if (seen) seen.add(next);
  return next;
}