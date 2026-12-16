import { inspectSsl } from '~~/server/utils/ssl';
import { buildStatusPayload } from '~~/server/utils/statusPayload';
import { readMonitors, readRecord } from '~~/server/utils/statusStore';

import type { ServiceDetailPayload } from '~~/app/features/status/types/status.types';

export default defineEventHandler(async (event): Promise<ServiceDetailPayload> => {
  const id = getRouterParam(event, 'id');
  const monitors = await readMonitors();
  const monitor = monitors.find((item) => item.id === id);
  if (!monitor) {
    throw createError({ statusCode: 404, statusMessage: 'Service not found' });
  }

  const [payload, record, ssl] = await Promise.all([
    buildStatusPayload(),
    readRecord(monitor.id),
    inspectSsl(monitor.url)
  ]);

  const service = payload.services.find((item) => item.id === monitor.id);
  if (!service) {
    throw createError({ statusCode: 404, statusMessage: 'Service not found' });
  }

  const latencies = record.recent
    .map((check) => check.latencyMs)
    .filter((value): value is number => value !== null);

  return {
    service,
    minLatencyMs: latencies.length > 0 ? Math.min(...latencies) : null,
    latencyPoints: record.recent.map((check) => ({
      timestamp: check.timestamp,
      latencyMs: check.latencyMs,
      state: check.state
    })),
    ssl,
    incidents: payload.incidents.filter((item) => item.serviceId === monitor.id),
    maintenances: payload.maintenances.filter((item) => item.serviceId === monitor.id)
  };
});
