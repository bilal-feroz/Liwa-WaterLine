import { useSyncExternalStore } from 'react';

/**
 * The four parts of the exhibit, plus two phone pages: one to join the room,
 * and the operator's run page that the weekly message links to.
 */
export type View = 'waterline' | 'message' | 'minutes' | 'log' | 'join' | 'run';

/** The sections listed in the header. The phone pages are reached by link only. */
export const VIEWS: readonly { id: View; label: string }[] = [
  { id: 'waterline', label: 'Waterline' },
  { id: 'message', label: 'Message' },
  { id: 'minutes', label: 'Minutes' },
  { id: 'log', label: 'Pump log' },
];

export function viewFromHash(hash: string): View {
  const id = hash.replace(/^#\/?/, '');
  return id === 'join' || id === 'run' || VIEWS.some((view) => view.id === id)
    ? (id as View)
    : 'waterline';
}

export function hrefFor(view: View): string {
  return `#/${view}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** Hash routing keeps the build a single static file that works offline. */
export function useView(): View {
  return useSyncExternalStore(
    subscribe,
    () => viewFromHash(window.location.hash),
    () => 'waterline',
  );
}

export function goTo(view: View): void {
  window.location.hash = hrefFor(view);
}
