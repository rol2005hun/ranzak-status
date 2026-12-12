import { assertAdmin } from '~~/server/utils/adminAuth';
import { editUpdateSchema } from '~~/server/utils/adminSchemas';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const updateId = getRouterParam(event, 'updateId');
  const parsed = editUpdateSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid update payload' });
  }
  const incidents = await readIncidents();
  const incident = incidents.find((item) => item.id === id);
  if (!incident) {
    throw createError({ statusCode: 404, statusMessage: 'Incident not found' });
  }
  const update = incident.updates.find((item) => item.id === updateId);
  if (!update) {
    throw createError({ statusCode: 404, statusMessage: 'Update not found' });
  }
  update.phase = parsed.data.phase;
  update.message = parsed.data.message;
  const latest = incident.updates[incident.updates.length - 1];
  if (latest && latest.id === update.id) {
    incident.resolvedAt = latest.phase === 'resolved' ? latest.timestamp : null;
  }
  await writeIncidents(incidents);
  return incident;
});
