import { assertAdmin } from '~~/server/utils/adminAuth';
import { readIncidents, writeIncidents } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const incidents = await readIncidents();
  const remaining = incidents.filter((item) => item.id !== id);
  if (remaining.length === incidents.length) {
    throw createError({ statusCode: 404, statusMessage: 'Incident not found' });
  }
  await writeIncidents(remaining);
  return { ok: true };
});
