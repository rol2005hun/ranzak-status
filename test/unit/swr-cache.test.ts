import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSwrCache } from '../../server/utils/swrCache';

describe('createSwrCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T11:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deduplicates concurrent cold-start requests', async () => {
    let calls = 0;
    const cache = createSwrCache(
      async () => {
        calls += 1;
        await Promise.resolve();
        return `value-${calls}`;
      },
      { freshTtlMs: 15_000, staleTtlMs: 120_000 }
    );

    const results = await Promise.all([cache.get(), cache.get(), cache.get(), cache.get()]);
    expect(calls).toBe(1);
    expect(results).toEqual(['value-1', 'value-1', 'value-1', 'value-1']);
  });

  it('serves fresh value within freshTtlMs without revalidating', async () => {
    let calls = 0;
    const cache = createSwrCache(
      async () => {
        calls += 1;
        return `value-${calls}`;
      },
      { freshTtlMs: 15_000, staleTtlMs: 120_000 }
    );

    expect(await cache.get()).toBe('value-1');
    vi.advanceTimersByTime(10_000);
    expect(await cache.get()).toBe('value-1');
    expect(calls).toBe(1);
  });

  it('serves stale value immediately and revalidates in background', async () => {
    let calls = 0;
    const cache = createSwrCache(
      async () => {
        calls += 1;
        return `value-${calls}`;
      },
      { freshTtlMs: 15_000, staleTtlMs: 120_000 }
    );

    expect(await cache.get()).toBe('value-1');
    vi.advanceTimersByTime(20_000);

    const stale = await cache.get();
    expect(stale).toBe('value-1');
    await Promise.resolve();
    await Promise.resolve();

    expect(calls).toBe(2);
    expect(await cache.get()).toBe('value-2');
  });

  it('blocks for fresh load after staleTtlMs expires', async () => {
    let calls = 0;
    const cache = createSwrCache(
      async () => {
        calls += 1;
        return `value-${calls}`;
      },
      { freshTtlMs: 15_000, staleTtlMs: 60_000 }
    );

    expect(await cache.get()).toBe('value-1');
    vi.advanceTimersByTime(70_000);
    expect(await cache.get()).toBe('value-2');
    expect(calls).toBe(2);
  });

  it('invalidates cached entry and prevents stale in-flight write', async () => {
    let calls = 0;
    let resolveFirst: ((value: string) => void) | null = null;
    const cache = createSwrCache(
      () => {
        calls += 1;
        if (calls === 1) {
          return new Promise<string>((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.resolve(`value-${calls}`);
      },
      { freshTtlMs: 15_000, staleTtlMs: 120_000 }
    );

    const firstPromise = cache.get();
    cache.invalidate();
    resolveFirst?.('stale-in-flight');
    expect(await firstPromise).toBe('stale-in-flight');

    expect(await cache.get()).toBe('value-2');
    expect(calls).toBe(2);
  });

  it('swallows background refresh errors while serving stale data', async () => {
    let calls = 0;
    const cache = createSwrCache(
      async () => {
        calls += 1;
        if (calls === 2) {
          throw new Error('Temporary DB error');
        }
        return `value-${calls}`;
      },
      { freshTtlMs: 15_000, staleTtlMs: 120_000 }
    );

    expect(await cache.get()).toBe('value-1');
    vi.advanceTimersByTime(20_000);
    expect(await cache.get()).toBe('value-1');
    await Promise.resolve();
    await Promise.resolve();

    expect(calls).toBe(2);
  });
});
