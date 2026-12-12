import { assertAdmin } from '~~/server/utils/adminAuth';
import { updateIncidentSchema } from '~~/server/utils/adminSchemas';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const parsed = updateIncidentSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid incident payload' });
  }
  const incidents = await readIncidents();
  const incident = incidents.find((item) => item.id === id);
  if (!incident) {
    throw createError({ statusCode: 404, statusMessage: 'Incident not found' });
  }
  incident.title = parsed.data.title;
  await writeIncidents(incidents);
  return incident;
});
