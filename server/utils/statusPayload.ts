import {
  CHECK_INTERVAL_MS,
  HISTORY_DAYS,
  RESOLVED_INCIDENT_DAYS,
  FAILURES_BEFORE_INCIDENT
} from '~~/server/utils/monitors';
import {
  readIncidents,
  readMaintenances,
  readMonitors,
  readRecords
} from '~~/server/utils/statusStore';
import { createSwrCache } from '~~/server/utils/swrCache';

import type {
  DailyStat,
  DayBar,
  Incident,
  MonitorConfig,
  MonitorRecord,
  ServiceStatus,
  ServiceSummary,
  StatusPayload
} from '~~/app/features/status/types/status.types';

const SEVERITY_RANK: Record<ServiceStatus, number> = {
  unknown: 0,
  operational: 1,
  degraded: 2,
  outage: 3
};

function worst(a: ServiceStatus, b: ServiceStatus): ServiceStatus {
  return SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b;
}

function buildDays(record: MonitorRecord): DayBar[] {
  const days: DayBar[] = [];
  const today = new Date();
  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
    const stat = record.daily[date];
    if (!stat || stat.total === 0) {
      days.push({ date, status: 'unknown', uptime: null, downMinutes: 0 });
      continue;
    }
    const uptime = ((stat.up + stat.slow) / stat.total) * 100;
    let status: ServiceStatus = 'operational';
    if (stat.down / stat.total >= 0.05) status = 'outage';
    else if (stat.down > 0 || stat.slow / stat.total >= 0.1) status = 'degraded';
    days.push({ date, status, uptime, downMinutes: stat.down });
  }
  return days;
}

function buildUptime(record: MonitorRecord, windowDays: number): number | null {
  const keys = Object.keys(record.daily).sort().slice(-windowDays);
  const stats = keys
    .map((key) => record.daily[key])
    .filter((stat): stat is DailyStat => stat !== undefined);
  const total = stats.reduce((sum, stat) => sum + stat.total, 0);
  if (total === 0) return null;
  const good = stats.reduce((sum, stat) => sum + stat.up + stat.slow, 0);
  return (good / total) * 100;
}

function currentStatus(record: MonitorRecord, openIncidents: Incident[]): ServiceStatus {
  const last = record.recent.at(-1);
  let status: ServiceStatus = 'unknown';
  if (last) {
    if (last.state === 'up') status = 'operational';
    else if (last.state === 'slow') status = 'degraded';
    else status = record.consecutiveFailures >= FAILURES_BEFORE_INCIDENT ? 'outage' : 'degraded';
  }
  for (const incident of openIncidents) {
    status = worst(status, incident.severity);
  }
  return status;
}

function buildService(
  monitor: MonitorConfig,
  record: MonitorRecord,
  incidents: Incident[]
): ServiceSummary {
  const open = incidents.filter(
    (incident) => incident.serviceId === monitor.id && incident.resolvedAt === null
  );
  const last = record.recent.at(-1);
  const own = incidents.filter((incident) => incident.serviceId === monitor.id);
  const latencies = record.recent
    .map((check) => check.latencyMs)
    .filter((value): value is number => value !== null);
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
      : null;
  return {
    id: monitor.id,
    name: monitor.name,
    url: monitor.url,
    description: monitor.description,
    icon: monitor.icon,
    group: monitor.group,
    status: currentStatus(record, open),
    latencyMs: last?.latencyMs ?? null,
    statusCode: last?.statusCode ?? null,
    lastError: last?.error ?? null,
    avgLatencyMs: avgLatency,
    maxLatencyMs: latencies.length > 0 ? Math.max(...latencies) : null,
    uptime: buildUptime(record, HISTORY_DAYS),
    uptime7: buildUptime(record, 7),
    uptime30: buildUptime(record, 30),
    totalChecks: Object.values(record.daily).reduce((sum, stat) => sum + stat.total, 0),
    trackedSince: Object.keys(record.daily).sort()[0] ?? null,
    lastIncidentAt:
      own
        .map((incident) => incident.startedAt)
        .sort()
        .at(-1) ?? null,
    incidentCount: own.length,
    lastCheckedAt: last?.timestamp ?? null,
    latencySeries: record.recent.map((check) => check.latencyMs ?? 0),
    days: buildDays(record),
    paused: Boolean(monitor.paused),
    slowThresholdMs: monitor.slowThresholdMs,
    failuresBeforeIncident: monitor.failuresBeforeIncident
  };
}

const PAYLOAD_FRESH_TTL_MS = 15_000;
const PAYLOAD_STALE_TTL_MS = 120_000;

async function computeStatusPayload(): Promise<StatusPayload> {
  const now = Date.now();
  const monitors = await readMonitors();
  const monitorIds = monitors.map((monitor) => monitor.id);
  const [incidents, maintenances, records] = await Promise.all([
    readIncidents(),
    readMaintenances(),
    readRecords(monitorIds)
  ]);
  const cutoff = now - RESOLVED_INCIDENT_DAYS * 86_400_000;
  const maintenanceCutoff = now - 30 * 86_400_000;

  const empty: MonitorRecord = {
    recent: [],
    daily: {},
    consecutiveFailures: 0,
    firstFailureAt: null
  };
  const services = monitors.map((monitor) =>
    buildService(monitor, records[monitor.id] ?? empty, incidents)
  );

  const visibleIncidents = incidents
    .filter(
      (incident) => incident.resolvedAt === null || new Date(incident.startedAt).getTime() >= cutoff
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const visibleMaintenances = maintenances
    .filter((item) => new Date(item.endsAt).getTime() >= maintenanceCutoff)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  const overall = services.reduce<ServiceStatus>(
    (acc, service) => (service.status === 'unknown' ? acc : worst(acc, service.status)),
    'unknown'
  );

  const withUptime = services.filter((service) => service.uptime !== null);
  const withLatency = services.filter((service) => service.avgLatencyMs !== null);

  return {
    overall,
    generatedAt: new Date().toISOString(),
    services,
    incidents: visibleIncidents,
    maintenances: visibleMaintenances,
    checkIntervalSeconds: CHECK_INTERVAL_MS / 1000,
    stats: {
      uptime:
        withUptime.length > 0
          ? withUptime.reduce((sum, service) => sum + (service.uptime ?? 0), 0) / withUptime.length
          : null,
      avgLatencyMs:
        withLatency.length > 0
          ? Math.round(
              withLatency.reduce((sum, service) => sum + (service.avgLatencyMs ?? 0), 0) /
                withLatency.length
            )
          : null,
      incidentCount: visibleIncidents.length,
      activeCount: visibleIncidents.filter((incident) => incident.resolvedAt === null).length,
      checkedServices: services.filter((service) => service.lastCheckedAt !== null).length
    }
  };
}

const statusPayloadCache = createSwrCache(computeStatusPayload, {
  freshTtlMs: PAYLOAD_FRESH_TTL_MS,
  staleTtlMs: PAYLOAD_STALE_TTL_MS
});

export function invalidateStatusCache(): void {
  statusPayloadCache.invalidate();
}

export function buildStatusPayload(): Promise<StatusPayload> {
  return statusPayloadCache.get();
}
