// Where saved data lives. Today: this browser (localStorage). Later: a backend.
// Everything else saves through SanzholProgress, which calls only get/set below, so
// connecting a server means writing one adapter with the same two async methods and
// calling SanzholStorage.use(serverAdapter) - no screen code changes.
window.SanzholStorage = (() => {
  const browserAdapter = {
    async get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch {
        return fallback; // private window or blocked storage: the app still works
      }
    },
    async set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* storage blocked: progress just isn't remembered */
      }
    },
  };

  let adapter = browserAdapter;
  return {
    use(next) {
      adapter = next;
    },
    get: (key, fallback) => adapter.get(key, fallback),
    set: (key, value) => adapter.set(key, value),
  };
})();
