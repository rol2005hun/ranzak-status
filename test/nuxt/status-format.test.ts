import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime';

import type { StatusPayload } from '@/features/status/types/status.types';

mockNuxtImport('useI18n', () => {
  return () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (!params) return key;
      return `${key}:${JSON.stringify(params)}`;
    },
    locale: ref('en')
  });
});

function createSamplePayload(): StatusPayload {
  return {
    overall: 'degraded',
    generatedAt: '2026-12-12T20:00:00.000Z',
    checkIntervalSeconds: 60,
    stats: {
      uptime: 98.5,
      avgLatencyMs: 250,
      incidentCount: 2,
      activeCount: 1,
      checkedServices: 1
    },
    services: [
      {
        id: 'kord',
        name: 'Kord',
        url: 'https://kord.ranzak.dev',
        description: 'kord.ranzak.dev',
        icon: '/ranzaKord.webp',
        group: 'core',
        status: 'degraded',
        latencyMs: 250,
        statusCode: 200,
        lastError: null,
        avgLatencyMs: 200,
        maxLatencyMs: 400,
        uptime: 98.5,
        uptime7: 99,
        uptime30: 98.5,
        totalChecks: 100,
        trackedSince: '2026-12-01',
        lastIncidentAt: '2026-12-11T20:00:00.000Z',
        incidentCount: 1,
        lastCheckedAt: '2026-12-12T20:00:00.000Z',
        latencySeries: [100, 200, 250],
        days: []
      }
    ],
    incidents: [
      {
        id: 'inc-active',
        serviceId: 'kord',
        title: 'Active issue',
        severity: 'outage',
        startedAt: '2026-12-12T19:00:00.000Z',
        resolvedAt: null,
        automatic: false,
        updates: []
      },
      {
        id: 'inc-past',
        serviceId: 'kord',
        title: 'Past issue',
        severity: 'degraded',
        startedAt: '2026-12-10T10:00:00.000Z',
        resolvedAt: '2026-12-10T11:00:00.000Z',
        automatic: true,
        updates: []
      }
    ],
    maintenances: [
      {
        id: 'maint-1',
        serviceId: 'kord',
        title: 'Server upgrade',
        message: 'Planned reboot.',
        startedAt: '2026-12-15T10:00:00.000Z',
        endsAt: '2026-12-15T11:00:00.000Z',
        createdAt: '2026-12-12T12:00:00.000Z'
      }
    ]
  };
}

describe('useStatusStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('exposes defaults before loading', () => {
    const store = useStatusStore();
    expect(store.isLoaded).toBe(false);
    expect(store.services).toEqual([]);
    expect(store.overall).toBe('unknown');
    expect(store.generatedAt).toBeNull();
    expect(store.stats).toBeNull();
    expect(store.checkIntervalSeconds).toBe(60);
    expect(store.activeIncidents).toEqual([]);
    expect(store.pastIncidents).toEqual([]);
    expect(store.maintenances).toEqual([]);
  });

  it('splits active and past incidents after load', () => {
    const store = useStatusStore();
    store.load(createSamplePayload());
    expect(store.isLoaded).toBe(true);
    expect(store.overall).toBe('degraded');
    expect(store.services).toHaveLength(1);
    expect(store.activeIncidents.map((item) => item.id)).toEqual(['inc-active']);
    expect(store.pastIncidents.map((item) => item.id)).toEqual(['inc-past']);
    expect(store.maintenances).toHaveLength(1);
  });
});

describe('useStatusFormat', () => {
  it('formats percent, uptime, durations, dates, and relative times', async () => {
    let api!: ReturnType<typeof useStatusFormat>;
    const Harness = defineComponent({
      setup() {
        api = useStatusFormat();
        return () => h('div');
      }
    });
    await mountSuspended(Harness);

    expect(api.formatPercent(null)).toBe('status.service.noLatency');
    expect(api.formatPercent(99.999)).toBe('100%');
    expect(api.formatPercent(98.456)).toBe('98.46%');

    expect(api.formatUptime(null)).toBe('status.service.noUptime');
    expect(api.formatUptime(100)).toContain('100');
    expect(api.formatUptime(95.2)).toContain('95.20');

    expect(api.formatDuration('2026-12-12T10:00:00.000Z', '2026-12-12T10:00:10.000Z')).toBe(
      'status.time.durationSeconds'
    );
    expect(api.formatDuration('2026-12-12T10:00:00.000Z', '2026-12-12T10:15:00.000Z')).toContain(
      'status.time.durationMinutes'
    );
    expect(api.formatDuration('2026-12-12T10:00:00.000Z', '2026-12-12T12:30:00.000Z')).toContain(
      'status.time.durationHours'
    );
    expect(api.formatDuration('2026-12-10T10:00:00.000Z', '2026-12-12T14:00:00.000Z')).toContain(
      'status.time.durationDays'
    );

    expect(api.formatDate('2026-12-12T10:00:00.000Z').length).toBeGreaterThan(0);
    expect(api.formatTime('2026-12-12T10:00:00.000Z').length).toBeGreaterThan(0);
    expect(api.formatDateTime('2026-12-12T10:00:00.000Z').length).toBeGreaterThan(0);

    const nowIso = new Date().toISOString();
    expect(api.formatRelative(nowIso)).toBe('status.time.justNow');
    expect(api.formatRelative(new Date(Date.now() - 30_000).toISOString()).length).toBeGreaterThan(
      0
    );
    expect(
      api.formatRelative(new Date(Date.now() - 5 * 60_000).toISOString()).length
    ).toBeGreaterThan(0);
    expect(
      api.formatRelative(new Date(Date.now() - 3 * 3_600_000).toISOString()).length
    ).toBeGreaterThan(0);
    expect(
      api.formatRelative(new Date(Date.now() - 2 * 86_400_000).toISOString()).length
    ).toBeGreaterThan(0);
  });
});
