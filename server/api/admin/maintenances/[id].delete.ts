import { assertAdmin } from '~~/server/utils/adminAuth';
import { readMaintenances, writeMaintenances } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const maintenances = await readMaintenances();
  const remaining = maintenances.filter((item) => item.id !== id);
  if (remaining.length === maintenances.length) {
    throw createError({ statusCode: 404, statusMessage: 'Maintenance not found' });
  }
  await writeMaintenances(remaining);
  return { ok: true };
});
