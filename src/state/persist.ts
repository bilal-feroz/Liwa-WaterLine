import type { AppState } from './appState';
import type { Store } from './createStore';
import { parseRecord, SAVED_KEYS, serialiseRecord, type SavedRecord } from './savedRecord';

/**
 * Keeps the block record and the pump log in this browser between visits.
 * Nothing here talks to a server: a farm's log stays on the owner's device
 * until they export it themselves.
 */
export const STORAGE_KEY = 'liwa-waterline/v1';

type ReadStorage = Pick<Storage, 'getItem'>;
type WriteStorage = Pick<Storage, 'setItem' | 'removeItem'>;

/** localStorage, or null where the browser blocks it (some private windows). */
export function browserStorage(): Storage | null {
  try {
    const storage = window.localStorage;
    const probe = `${STORAGE_KEY}/probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function loadRecord(storage: ReadStorage): Partial<SavedRecord> {
  try {
    return parseRecord(storage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

/** False when the write failed, for example when storage is full. */
export function saveRecord(storage: WriteStorage, state: SavedRecord): boolean {
  try {
    storage.setItem(STORAGE_KEY, serialiseRecord(state));
    return true;
  } catch {
    return false;
  }
}

/** Write the record whenever one of its parts changes. Dial and camera moves are not saved. */
export function keepRecordSaved(store: Store<AppState>, storage: WriteStorage): () => void {
  return store.subscribe((state, previous) => {
    if (SAVED_KEYS.some((key) => state[key] !== previous[key])) saveRecord(storage, state);
  });
}

let device: WriteStorage | null = null;

/**
 * Restore the saved record, then keep it saved. Returns false where storage
 * is blocked, in which case the app simply starts from the example each time.
 */
export function startSaving(
  store: Store<AppState>,
  storage: Storage | null = browserStorage(),
): boolean {
  if (!storage) return false;
  device = storage;

  const saved = loadRecord(storage);
  store.set((state) => ({
    ...saved,
    // The dial rests on the usual run of whichever block was restored.
    dialMinutes: (saved.block ?? state.block).usualMinutes,
  }));
  keepRecordSaved(store, storage);
  return true;
}

export function isSaving(): boolean {
  return device !== null;
}

/** Remove the saved copy from this browser. Reset the live state first. */
export function forgetSavedRecord(): void {
  try {
    device?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to remove if storage has gone away.
  }
}
