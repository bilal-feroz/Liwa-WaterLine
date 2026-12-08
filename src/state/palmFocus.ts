import { createStore, useStore } from './createStore';

/** One palm picked out in the scene: where it stands in the block. */
export interface FocusedPalm {
  /** Its place in the layout, from 0. */
  index: number;
  /** Row from the front of the block, from 1. */
  row: number;
  /** Place along its row, from 1. */
  place: number;
}

/**
 * The palm under the pointer, or the one last tapped. The scene sets it and
 * the label over the canvas reads it. Never saved, never sent to the room.
 */
const store = createStore<{ palm: FocusedPalm | null }>({ palm: null });

export function focusPalm(palm: FocusedPalm | null): void {
  if (palm?.index === store.get().palm?.index) return;
  store.set({ palm });
}

export function focusedPalm(): FocusedPalm | null {
  return store.get().palm;
}

export function useFocusedPalm(): FocusedPalm | null {
  return useStore(store, (state) => state.palm);
}
