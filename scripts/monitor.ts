import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';

import { MongoClient } from 'mongodb';

import {
  CHECK_INTERVAL_MS,
  FAILURES_BEFORE_INCIDENT,
  HISTORY_DAYS,
  MONITORS,
  RECENT_CHECKS_LIMIT,
  REQUEST_TIMEOUT_MS,
  SLOW_THRESHOLD_MS
} from '../server/utils/monitors';

import type {
  CheckResult,
  Incident,
  MonitorConfig,
  MonitorRecord
} from '../app/features/status/types/status.types';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const uri = process.env.NUXT_MONGODB_URI || process.env.MONGODB_URI || '';
if (!uri) {
  console.error('Missing NUXT_MONGODB_URI in environment or .env');
  process.exit(1);
}

const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 5_000 });

function emptyRecord(): MonitorRecord {
  return { recent: [], daily: {}, consecutiveFailures: 0, firstFailureAt: null };
}

function pruneDaily(record: MonitorRecord): void {
  const keys = Object.keys(record.daily).sort();
  if (keys.length <= HISTORY_DAYS) return;
  const kept = keys.slice(-HISTORY_DAYS);
  record.daily = Object.fromEntries(
    kept.flatMap((key) => (record.daily[key] ? [[key, record.daily[key]]] : []))
  );
}

async function probe(monitor: MonitorConfig): Promise<CheckResult> {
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
    return {
      timestamp,
      state: latencyMs > SLOW_THRESHOLD_MS ? 'slow' : 'up',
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
): void {
  const open = incidents.find(
    (incident) =>
      incident.serviceId === monitor.id && incident.automatic && incident.resolvedAt === null
  );

  if (result.state === 'down') {
    if (!open && record.consecutiveFailures >= FAILURES_BEFORE_INCIDENT) {
      incidents.push({
        id: randomUUID(),
        serviceId: monitor.id,
        title: `${monitor.name} is unreachable`,
        severity: 'outage',
        startedAt: record.firstFailureAt ?? result.timestamp,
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
      });
    }
    return;
  }

  if (open) {
    open.resolvedAt = result.timestamp;
    open.updates.push({
      id: randomUUID(),
      timestamp: result.timestamp,
      phase: 'resolved',
      message: 'The service is responding normally again.'
    });
  }
}

async function runCycle(): Promise<void> {
  const db = client.db();
  const recordsCol = db.collection<{ _id: string; record: MonitorRecord }>('status_records');
  const incidentsCol = db.collection<{ _id: string; items: Incident[] }>('status_incidents');

  const results = await Promise.all(
    MONITORS.map(async (monitor) => ({ monitor, result: await probe(monitor) }))
  );

  const incidentsDoc = await incidentsCol.findOne({ _id: 'all' });
  const incidents = incidentsDoc?.items ?? [];

  for (const { monitor, result } of results) {
    const doc = await recordsCol.findOne({ _id: monitor.id });
    const record = doc?.record ?? emptyRecord();

    if (result.state === 'down') {
      record.firstFailureAt ??= result.timestamp;
      record.consecutiveFailures += 1;
    } else {
      record.consecutiveFailures = 0;
    }

    reconcileIncident(incidents, monitor, record, result);

    if (result.state !== 'down') {
      record.firstFailureAt = null;
    }

    record.recent.push(result);
    record.recent = record.recent.slice(-RECENT_CHECKS_LIMIT);

    const key = result.timestamp.slice(0, 10);
    const day = (record.daily[key] ??= { total: 0, up: 0, slow: 0, down: 0 });
    day.total += 1;
    day[result.state] += 1;
    pruneDaily(record);

    await recordsCol.updateOne({ _id: monitor.id }, { $set: { record } }, { upsert: true });
    console.log(
      `[${result.timestamp}] ${monitor.id}: ${result.state} (${result.latencyMs ?? '-'}ms)`
    );
  }

  await incidentsCol.updateOne({ _id: 'all' }, { $set: { items: incidents } }, { upsert: true });
}

await client.connect();
console.log('Status monitor connected to MongoDB');

let running = false;
async function tick(): Promise<void> {
  if (running) return;
  running = true;
  try {
    await runCycle();
  } catch (error: unknown) {
    console.error('[monitor] check cycle failed', error);
  } finally {
    running = false;
  }
}

await tick();
setInterval(tick, CHECK_INTERVAL_MS);
