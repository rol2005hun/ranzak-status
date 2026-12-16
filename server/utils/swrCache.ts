export interface SwrCacheOptions {
  freshTtlMs: number;
  staleTtlMs: number;
}

interface CacheEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

export interface SwrCache<T> {
  get: () => Promise<T>;
  invalidate: () => void;
}

export function createSwrCache<T>(loader: () => Promise<T>, options: SwrCacheOptions): SwrCache<T> {
  let entry: CacheEntry<T> | null = null;
  let inFlight: Promise<T> | null = null;
  let epoch = 0;

  function refresh(): Promise<T> {
    if (inFlight) return inFlight;

    const startEpoch = epoch;
    const promise = loader()
      .then((value) => {
        if (epoch === startEpoch) {
          const now = Date.now();
          entry = {
            value,
            freshUntil: now + options.freshTtlMs,
            staleUntil: now + options.staleTtlMs
          };
        }
        return value;
      })
      .finally(() => {
        if (inFlight === promise) {
          inFlight = null;
        }
      });

    inFlight = promise;
    return promise;
  }

  function get(): Promise<T> {
    const now = Date.now();
    if (entry) {
      if (now < entry.freshUntil) {
        return Promise.resolve(entry.value);
      }
      if (now < entry.staleUntil) {
        void refresh().catch(() => undefined);
        return Promise.resolve(entry.value);
      }
    }
    return refresh();
  }

  function invalidate(): void {
    epoch += 1;
    entry = null;
  }

  return { get, invalidate };
}
