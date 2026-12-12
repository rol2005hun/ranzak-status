import { assertAdmin } from '~~/server/utils/adminAuth';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const updateId = getRouterParam(event, 'updateId');
  const incidents = await readIncidents();
  const incident = incidents.find((item) => item.id === id);
  if (!incident) {
    throw createError({ statusCode: 404, statusMessage: 'Incident not found' });
  }
  const remaining = incident.updates.filter((item) => item.id !== updateId);
  if (remaining.length === incident.updates.length) {
    throw createError({ statusCode: 404, statusMessage: 'Update not found' });
  }
  if (remaining.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Cannot delete the last update' });
  }
  incident.updates = remaining;
  const latest = incident.updates[incident.updates.length - 1];
  incident.resolvedAt = latest && latest.phase === 'resolved' ? latest.timestamp : null;
  await writeIncidents(incidents);
  return incident;
});
