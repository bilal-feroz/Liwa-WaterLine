import { createStore, useStore } from './createStore';

/**
 * Whether the visitor has found out that the scene can be handled. The line
 * that says so goes away once they have turned or zoomed the view themselves.
 * Kept for the visit only: it is never saved and never sent to the room.
 */
const store = createStore({ explored: false });

export function markExplored(): void {
  store.set({ explored: true });
}

export function hasExplored(): boolean {
  return store.get().explored;
}

export function useExplored(): boolean {
  return useStore(store, (state) => state.explored);
}
