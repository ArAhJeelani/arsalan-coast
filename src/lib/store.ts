import { useSyncExternalStore } from 'react';

export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
  return {
    get: () => state,
    set(patch: Partial<T>) { state = { ...state, ...patch }; for (const fn of listeners) fn(); },
    subscribe,
    /** The server snapshot is always the initial state, so hydration matches the prerendered HTML. */
    use: () => useSyncExternalStore(subscribe, () => state, () => initial),
  };
}
