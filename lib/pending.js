export function createPendingStore(ttlMs = 30 * 60 * 1000, now = () => Date.now()) {
  const map = new Map();
  const prune = (t = now()) => {
    for (const [key, entry] of map) {
      if (t - entry.armedAt > ttlMs) map.delete(key);
    }
  };
  return {
    arm(sessionId, entry) {
      prune();
      const next = {
        actionId: String(entry?.actionId ?? ''),
        speech: String(entry?.speech ?? ''),
        note: String(entry?.note ?? ''),
        armedAt: now(),
      };
      map.set(String(sessionId), next);
      return { ...next };
    },
    peek(sessionId) {
      prune();
      const entry = map.get(String(sessionId));
      return entry ? { ...entry } : null;
    },
    take(sessionId) {
      prune();
      const entry = map.get(String(sessionId));
      if (!entry) return null;
      map.delete(String(sessionId));
      return { ...entry };
    },
    clear(sessionId) {
      map.delete(String(sessionId));
    },
    size() {
      prune();
      return map.size;
    },
  };
}
