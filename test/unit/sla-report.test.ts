import { describe, it, expect } from 'vitest';

import {
  buildSlaMonthlyReport,
  currentMonthKey,
  formatSlaReportCsv,
  isValidMonth
} from '../../server/utils/slaReport';

import type {
  Incident,
  Maintenance,
  MonitorConfig,
  MonitorRecord
} from '../../app/features/status/types/status.types';

const monitors: MonitorConfig[] = [
  {
    id: 'api',
    name: 'Core API, Main',
    url: 'https://api.example.com',
    description: 'api.example.com',
    icon: 'ph:stack',
    group: 'core'
  },
  {
    id: 'web',
    name: 'Web App',
    url: 'https://app.example.com',
    description: 'app.example.com',
    icon: 'ph:app-window',
    group: 'apps'
  }
];

describe('slaReport', () => {
  it('validates YYYY-MM month format', () => {
    expect(isValidMonth('2026-01')).toBe(true);
    expect(isValidMonth('2026-12')).toBe(true);
    expect(isValidMonth('2026-00')).toBe(false);
    expect(isValidMonth('2026-13')).toBe(false);
    expect(isValidMonth('2026-1')).toBe(false);
    expect(isValidMonth('invalid')).toBe(false);
  });

  it('extracts currentMonthKey from Date', () => {
    expect(currentMonthKey(new Date('2026-12-16T10:00:00.000Z'))).toBe('2026-12');
  });

  it('builds monthly SLA report with uptime, MTTR, incidents and maintenances', () => {
    const records: Record<string, MonitorRecord> = {
      api: {
        recent: [],
        daily: {
          '2026-12-01': { total: 100, up: 95, slow: 3, down: 2 },
          '2026-12-02': { total: 100, up: 100, slow: 0, down: 0 },
          '2026-11-30': { total: 100, up: 0, slow: 0, down: 100 }
        },
        consecutiveFailures: 0,
        firstFailureAt: null
      }
    };

    const incidents: Incident[] = [
      {
        id: 'inc-1',
        serviceId: 'api',
        title: 'API outage',
        severity: 'outage',
        startedAt: '2026-12-01T10:00:00.000Z',
        resolvedAt: '2026-12-01T10:30:00.000Z',
        automatic: true,
        updates: []
      },
      {
        id: 'inc-2',
        serviceId: 'api',
        title: 'November incident',
        severity: 'degraded',
        startedAt: '2026-11-20T10:00:00.000Z',
        resolvedAt: '2026-11-20T10:15:00.000Z',
        automatic: false,
        updates: []
      }
    ];

    const maintenances: Maintenance[] = [
      {
        id: 'm-1',
        serviceId: 'web',
        title: 'Deploy',
        message: 'Rolling update',
        startedAt: '2026-12-05T02:00:00.000Z',
        endsAt: '2026-12-05T02:30:00.000Z',
        createdAt: '2026-12-01T00:00:00.000Z'
      }
    ];

    const report = buildSlaMonthlyReport(
      '2026-12',
      monitors,
      records,
      incidents,
      maintenances,
      new Date('2026-12-16T11:00:00.000Z')
    );

    expect(report.month).toBe('2026-12');
    expect(report.generatedAt).toBe('2026-12-16T11:00:00.000Z');
    expect(report.totalIncidents).toBe(1);
    expect(report.totalMaintenances).toBe(1);
    expect(report.overallUptimePercent).toBe(99);

    const api = report.services[0];
    expect(api?.uptimePercent).toBe(99);
    expect(api?.totalChecks).toBe(200);
    expect(api?.upChecks).toBe(195);
    expect(api?.slowChecks).toBe(3);
    expect(api?.downChecks).toBe(2);
    expect(api?.downtimeMinutes).toBe(2);
    expect(api?.incidentCount).toBe(1);
    expect(api?.outageIncidents).toBe(1);
    expect(api?.mttrMinutes).toBe(30);

    const web = report.services[1];
    expect(web?.uptimePercent).toBeNull();
    expect(web?.maintenanceCount).toBe(1);
  });

  it('formats SLA report as RFC 4180 CSV with escaped fields', () => {
    const report = buildSlaMonthlyReport(
      '2026-12',
      monitors,
      {},
      [],
      [],
      new Date('2026-12-16T11:00:00.000Z')
    );

    const csv = formatSlaReportCsv(report);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('month,service_id,service_name');
    expect(lines[1]).toContain('"Core API, Main"');
    expect(lines[2]).toContain('Web App');
  });
});
