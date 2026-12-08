import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { exampleLog } from '../data/exampleLog';
import { initialState, type AppState } from './appState';
import { createStore } from './createStore';
import {
  forgetSavedRecord,
  isSaving,
  keepRecordSaved,
  loadRecord,
  saveRecord,
  startSaving,
  STORAGE_KEY,
} from './persist';

/** A stand-in for localStorage that counts its writes. */
function fakeStorage(seed: Record<string, string> = {}) {
  const items = new Map(Object.entries(seed));
  let writes = 0;
  const storage: Storage = {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      writes += 1;
      items.set(key, value);
    },
  };
  return { storage, items, writes: () => writes };
}

const newStore = () => createStore<AppState>(initialState());

describe('saveRecord and loadRecord', () => {
  it('reads back what was saved', () => {
    const { storage } = fakeStorage();
    const state = { ...initialState(), runs: exampleLog(BLOCK_A.id) };

    expect(saveRecord(storage, state)).toBe(true);
    expect(loadRecord(storage).runs).toEqual(state.runs);
  });

  it('loads nothing from an empty browser', () => {
    expect(loadRecord(fakeStorage().storage)).toEqual({});
  });

  it('reports a failed write instead of throwing', () => {
    const full: Pick<Storage, 'setItem' | 'removeItem'> = {
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
      removeItem: () => {},
    };
    expect(saveRecord(full, initialState())).toBe(false);
  });

  it('loads nothing when reading storage throws', () => {
    const blocked: Pick<Storage, 'getItem'> = {
      getItem: () => {
        throw new DOMException('Denied', 'SecurityError');
      },
    };
    expect(loadRecord(blocked)).toEqual({});
  });
});

describe('keepRecordSaved', () => {
  it('saves when the block record changes', () => {
    const { storage, items } = fakeStorage();
    const store = newStore();
    keepRecordSaved(store, storage);

    store.set({ block: { ...BLOCK_A, palms: 24 } });

    expect(loadRecord(storage).block?.palms).toBe(24);
    expect(items.has(STORAGE_KEY)).toBe(true);
  });

  it('does not write for dial or camera moves', () => {
    const { storage, writes } = fakeStorage();
    const store = newStore();
    keepRecordSaved(store, storage);

    store.set({ dialMinutes: 40, dragging: true });
    store.set({ shot: 'tank', planRevealed: true });

    expect(writes()).toBe(0);
  });

  it('stops saving once unsubscribed', () => {
    const { storage, writes } = fakeStorage();
    const store = newStore();
    const stop = keepRecordSaved(store, storage);

    stop();
    store.set({ lang: 'ar' });

    expect(writes()).toBe(0);
  });
});

describe('startSaving', () => {
  it('restores a saved record and rests the dial on its usual run', () => {
    const seedStore = fakeStorage();
    saveRecord(seedStore.storage, {
      ...initialState(),
      block: { ...BLOCK_A, usualMinutes: 65 },
      lang: 'ar',
    });

    const store = newStore();
    expect(startSaving(store, seedStore.storage)).toBe(true);

    expect(store.get().block.usualMinutes).toBe(65);
    expect(store.get().dialMinutes).toBe(65);
    expect(store.get().lang).toBe('ar');
    expect(isSaving()).toBe(true);
  });

  it('starts from the example when the save is damaged', () => {
    const { storage } = fakeStorage({ [STORAGE_KEY]: '{"version":1,"block":{"palms":-3}}' });
    const store = newStore();

    startSaving(store, storage);

    expect(store.get().block).toEqual(BLOCK_A);
  });

  it('does nothing where storage is blocked', () => {
    const store = newStore();
    expect(startSaving(store, null)).toBe(false);
    expect(store.get()).toEqual(initialState());
  });

  it('forgets the saved copy on request', () => {
    const { storage, items } = fakeStorage();
    const store = newStore();
    startSaving(store, storage);
    store.set({ lang: 'ur' });
    expect(items.has(STORAGE_KEY)).toBe(true);

    forgetSavedRecord();

    expect(items.has(STORAGE_KEY)).toBe(false);
  });
});
