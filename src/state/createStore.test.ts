import { describe, expect, it, vi } from 'vitest';
import { createStore } from './createStore';

describe('createStore', () => {
  it('merges a patch into the state', () => {
    const store = createStore({ minutes: 50, dragging: false });
    store.set({ minutes: 40 });
    expect(store.get()).toEqual({ minutes: 40, dragging: false });
  });

  it('accepts an updater function', () => {
    const store = createStore({ guesses: [45] });
    store.set((state) => ({ guesses: [...state.guesses, 38] }));
    expect(store.get().guesses).toEqual([45, 38]);
  });

  it('notifies listeners with the new and previous state', () => {
    const store = createStore({ minutes: 50 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ minutes: 40 });
    expect(listener).toHaveBeenCalledWith({ minutes: 40 }, { minutes: 50 });
  });

  it('stays quiet when nothing changed', () => {
    const store = createStore({ minutes: 50 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ minutes: 50 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('stops notifying after unsubscribe', () => {
    const store = createStore({ minutes: 50 });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.set({ minutes: 40 });
    expect(listener).not.toHaveBeenCalled();
  });
});
