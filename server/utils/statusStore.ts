import { randomUUID } from 'node:crypto';

import { notifyIncidentOpened, notifyIncidentUpdate } from '~~/server/utils/discord';
import { checkSslAlerts } from '~~/server/utils/sslAlerts';
import { invalidateStatusCache } from '~~/server/utils/statusPayload';
import {
  FAILURES_BEFORE_INCIDENT,
  HISTORY_DAYS,
  MONITORS,
  RECENT_CHECKS_LIMIT,
  REQUEST_TIMEOUT_MS,
  SLOW_THRESHOLD_MS
} from '~~/server/utils/monitors';
import { getMongoDb } from '~~/server/utils/mongo';

import type {
  CheckResult,
  Incident,
  Maintenance,
  MonitorConfig,
  MonitorRecord
} from '~~/app/features/status/types/status.types';

const RECORD_PREFIX = 'record:';
const INCIDENTS_KEY = 'incidents';
const MAINTENANCES_KEY = 'maintenances';
const MONITORS_KEY = 'monitors';
const RECORDS_COLLECTION = 'status_records';
const INCIDENTS_COLLECTION = 'status_incidents';
const MAINTENANCES_COLLECTION = 'status_maintenances';
const MONITORS_COLLECTION = 'status_monitors';

function storage() {
  return useStorage('status');
}

function emptyRecord(): MonitorRecord {
  return { recent: [], daily: {}, consecutiveFailures: 0, firstFailureAt: null };
}

export async function readRecord(serviceId: string): Promise<MonitorRecord> {
  const db = await getMongoDb();
  if (db) {
    const doc = await db
      .collection<{ _id: string; record: MonitorRecord }>(RECORDS_COLLECTION)
      .findOne({ _id: serviceId });
    return doc?.record ?? emptyRecord();
  }
  const stored = await storage().getItem<MonitorRecord>(`${RECORD_PREFIX}${serviceId}`);
  return stored ?? emptyRecord();
}

export async function readRecords(serviceIds: string[]): Promise<Record<string, MonitorRecord>> {
  const result: Record<string, MonitorRecord> = {};
  const db = await getMongoDb();
  if (db) {
    const docs = await db
      .collection<{ _id: string; record: MonitorRecord }>(RECORDS_COLLECTION)
      .find({ _id: { $in: serviceIds } })
      .toArray();
    for (const id of serviceIds) {
      result[id] = docs.find((doc) => doc._id === id)?.record ?? emptyRecord();
    }
    return result;
  }
  await Promise.all(
    serviceIds.map(async (id) => {
      result[id] =
        (await storage().getItem<MonitorRecord>(`${RECORD_PREFIX}${id}`)) ?? emptyRecord();
    })
  );
  return result;
}

async function writeRecord(serviceId: string, record: MonitorRecord): Promise<void> {
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<{ _id: string; record: MonitorRecord }>(RECORDS_COLLECTION)
      .updateOne({ _id: serviceId }, { $set: { record } }, { upsert: true });
    return;
  }
  await storage().setItem(`${RECORD_PREFIX}${serviceId}`, record);
}

export async function readIncidents(): Promise<Incident[]> {
  const db = await getMongoDb();
  if (db) {
    const doc = await db
      .collection<{ _id: string; items: Incident[] }>(INCIDENTS_COLLECTION)
      .findOne({ _id: 'all' });
    return doc?.items ?? [];
  }
  const stored = await storage().getItem<Incident[]>(INCIDENTS_KEY);
  return stored ?? [];
}

export async function writeIncidents(incidents: Incident[]): Promise<void> {
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<{ _id: string; items: Incident[] }>(INCIDENTS_COLLECTION)
      .updateOne({ _id: 'all' }, { $set: { items: incidents } }, { upsert: true });
    invalidateStatusCache();
    return;
  }
  await storage().setItem(INCIDENTS_KEY, incidents);
  invalidateStatusCache();
}

export async function readMaintenances(): Promise<Maintenance[]> {
  const db = await getMongoDb();
  if (db) {
    const doc = await db
      .collection<{ _id: string; items: Maintenance[] }>(MAINTENANCES_COLLECTION)
      .findOne({ _id: 'all' });
    return doc?.items ?? [];
  }
  const stored = await storage().getItem<Maintenance[]>(MAINTENANCES_KEY);
  return stored ?? [];
}

export async function writeMaintenances(maintenances: Maintenance[]): Promise<void> {
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<{ _id: string; items: Maintenance[] }>(MAINTENANCES_COLLECTION)
      .updateOne({ _id: 'all' }, { $set: { items: maintenances } }, { upsert: true });
    invalidateStatusCache();
    return;
  }
  await storage().setItem(MAINTENANCES_KEY, maintenances);
  invalidateStatusCache();
}

export async function readMonitors(): Promise<MonitorConfig[]> {
  const db = await getMongoDb();
  if (db) {
    const doc = await db
      .collection<{ _id: string; items: MonitorConfig[] }>(MONITORS_COLLECTION)
      .findOne({ _id: 'all' });
    if (doc?.items && doc.items.length > 0) {
      return doc.items;
    }
    const seed = [...MONITORS];
    await writeMonitors(seed);
    return seed;
  }
  const stored = await storage().getItem<MonitorConfig[]>(MONITORS_KEY);
  if (stored && stored.length > 0) {
    return stored;
  }
  const seed = [...MONITORS];
  await writeMonitors(seed);
  return seed;
}

export async function writeMonitors(monitors: MonitorConfig[]): Promise<void> {
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<{ _id: string; items: MonitorConfig[] }>(MONITORS_COLLECTION)
      .updateOne({ _id: 'all' }, { $set: { items: monitors } }, { upsert: true });
    invalidateStatusCache();
    return;
  }
  await storage().setItem(MONITORS_KEY, monitors);
  invalidateStatusCache();
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function pruneDaily(record: MonitorRecord): void {
  const keys = Object.keys(record.daily).sort();
  if (keys.length <= HISTORY_DAYS) return;
  const kept = keys.slice(-HISTORY_DAYS);
  record.daily = Object.fromEntries(
    kept.flatMap((key) => (record.daily[key] ? [[key, record.daily[key]]] : []))
  );
}

export async function probe(monitor: MonitorConfig): Promise<CheckResult> {
  const startedAt = performance.now();
  const timestamp = new Date().toISOString();
  try {
    const response = await fetch(monitor.url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { 'user-agent': 'ranzak-status/1.0' }
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    await response.body?.cancel();
    if (response.status >= 500 || response.status === 404 || response.status === 408) {
      return {
        timestamp,
        state: 'down',
        statusCode: response.status,
        latencyMs,
        error: `HTTP ${response.status}`
      };
    }
    const slowThreshold = monitor.slowThresholdMs ?? SLOW_THRESHOLD_MS;
    return {
      timestamp,
      state: latencyMs > slowThreshold ? 'slow' : 'up',
      statusCode: response.status,
      latencyMs,
      error: null
    };
  } catch (error: unknown) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    const cause =
      error instanceof Error ? (error.cause as { code?: string } | undefined) : undefined;
    const message = timedOut
      ? `No response within ${REQUEST_TIMEOUT_MS / 1000}s`
      : (cause?.code ?? (error instanceof Error ? error.message : 'Unknown error'));
    return { timestamp, state: 'down', statusCode: null, latencyMs: null, error: message };
  }
}

function reconcileIncident(
  incidents: Incident[],
  monitor: MonitorConfig,
  record: MonitorRecord,
  result: CheckResult
): (() => Promise<void>) | null {
  const open = incidents.find(
    (incident) =>
      incident.serviceId === monitor.id && incident.automatic && incident.resolvedAt === null
  );

  const failuresRequired = monitor.failuresBeforeIncident ?? FAILURES_BEFORE_INCIDENT;
  if (result.state === 'down') {
    if (!open && record.consecutiveFailures >= failuresRequired) {
      const startedAt = record.firstFailureAt ?? result.timestamp;
      const incident: Incident = {
        id: randomUUID(),
        serviceId: monitor.id,
        title: `${monitor.name} is unreachable`,
        severity: 'outage',
        startedAt,
        resolvedAt: null,
        automatic: true,
        updates: [
          {
            id: randomUUID(),
            timestamp: result.timestamp,
            phase: 'investigating',
            message: `Automatic monitoring detected ${record.consecutiveFailures} consecutive failed checks (${result.error ?? 'no response'}).`
          }
        ]
      };
      incidents.push(incident);
      return () => notifyIncidentOpened(incident);
    }
    return null;
  }

  if (open) {
    const message = 'The service is responding normally again.';
    open.resolvedAt = result.timestamp;
    open.updates.push({
      id: randomUUID(),
      timestamp: result.timestamp,
      phase: 'resolved',
      message
    });
    return () => notifyIncidentUpdate(open, message, 'resolved');
  }

  return null;
}

export async function runAllChecks(): Promise<void> {
  const monitors = (await readMonitors()).filter((monitor) => !monitor.paused);
  const results = await Promise.all(
    monitors.map(async (monitor) => ({ monitor, result: await probe(monitor) }))
  );
  const incidents = await readIncidents();
  const notifications: Array<() => Promise<void>> = [];

  for (const { monitor, result } of results) {
    const record = await readRecord(monitor.id);

    if (result.state === 'down') {
      record.firstFailureAt ??= result.timestamp;
      record.consecutiveFailures += 1;
    } else {
      record.consecutiveFailures = 0;
    }

    const notify = reconcileIncident(incidents, monitor, record, result);
    if (notify) notifications.push(notify);

    if (result.state !== 'down') {
      record.firstFailureAt = null;
    }

    record.recent.push(result);
    record.recent = record.recent.slice(-RECENT_CHECKS_LIMIT);

    const key = dayKey(result.timestamp);
    const day = (record.daily[key] ??= { total: 0, up: 0, slow: 0, down: 0 });
    day.total += 1;
    day[result.state] += 1;
    pruneDaily(record);

    await writeRecord(monitor.id, record);
  }

  await writeIncidents(incidents);
  await Promise.all(notifications.map((notify) => notify()));
  void checkSslAlerts();
}
