// A student setting (such as Quick-Fire "More time") that is saved through the toolkit's store
// when it can be, and always kept for the session when it can't. The toolkit's store swallows
// storage errors, so writes can vanish without a trace; the session copy is what counts. Pure.

export function createSessionSetting(store, key, fallback) {
  let value = fallback;
  try {
    if (store) value = store.get(key, fallback);
  } catch {
    value = fallback;
  }
  return {
    get: () => value,
    set(next) {
      value = next;
      try { if (store) store.set(key, next); } catch { /* storage blocked: keep the session value */ }
    },
  };
}
