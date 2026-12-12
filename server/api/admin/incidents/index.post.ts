import { randomUUID } from 'node:crypto';

import { assertAdmin } from '~~/server/utils/adminAuth';
import { createIncidentSchema } from '~~/server/utils/adminSchemas';
import { notifyIncidentOpened } from '~~/server/utils/discord';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

import type { Incident } from '~~/app/features/status/types/status.types';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const parsed = createIncidentSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid incident payload' });
  }
  const now = new Date().toISOString();
  const incident: Incident = {
    id: randomUUID(),
    serviceId: parsed.data.serviceId,
    title: parsed.data.title,
    severity: parsed.data.severity,
    startedAt: now,
    resolvedAt: null,
    automatic: false,
    updates: [
      { id: randomUUID(), timestamp: now, phase: 'investigating', message: parsed.data.message }
    ]
  };
  const incidents = await readIncidents();
  incidents.push(incident);
  await writeIncidents(incidents);
  await notifyIncidentOpened(incident);
  return incident;
});
