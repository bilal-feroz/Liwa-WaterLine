const KEY = 'waterline-phone';

/**
 * An anonymous id for this tab, so the stage keeps one guess per phone and
 * hands it back after a reload. It names nobody and is gone when the tab closes.
 */
export function phoneId(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): string {
  let store = storage;
  if (store === undefined) {
    try {
      store = window.sessionStorage;
    } catch {
      store = null;
    }
  }

  const fresh = () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const saved = store?.getItem(KEY);
    if (saved && saved.length <= 64) return saved;
    const id = fresh();
    store?.setItem(KEY, id);
    return id;
  } catch {
    return fresh();
  }
}
