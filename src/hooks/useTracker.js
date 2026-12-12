import { useMemo, useSyncExternalStore } from 'react';
import { getState, subscribe } from '../store/trackerStore.js';

// The store replaces its state object on every commit, so the object identity
// itself is a stable, cacheable snapshot for useSyncExternalStore.
function getSnapshot() {
  return getState();
}

function getServerSnapshot() {
  return getState();
}

export function useTracker() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useDerived(compute, deps = []) {
  const state = useTracker();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => compute(state), [state, ...deps]);
}