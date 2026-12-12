import { randomUUID } from 'node:crypto';

import { assertAdmin } from '~~/server/utils/adminAuth';
import { addUpdateSchema } from '~~/server/utils/adminSchemas';
import { notifyIncidentUpdate } from '~~/server/utils/discord';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const parsed = addUpdateSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid update payload' });
  }
  const incidents = await readIncidents();
  const incident = incidents.find((item) => item.id === id);
  if (!incident) {
    throw createError({ statusCode: 404, statusMessage: 'Incident not found' });
  }
  const now = new Date().toISOString();
  incident.updates.push({
    id: randomUUID(),
    timestamp: now,
    phase: parsed.data.phase,
    message: parsed.data.message
  });
  incident.resolvedAt = parsed.data.phase === 'resolved' ? now : null;
  await writeIncidents(incidents);
  await notifyIncidentUpdate(incident, parsed.data.message, parsed.data.phase);
  return incident;
});
