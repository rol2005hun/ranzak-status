import { assertAdmin } from '~~/server/utils/adminAuth';
import { updateMaintenanceSchema } from '~~/server/utils/adminSchemas';
import { readMaintenances, writeMaintenances } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const parsed = updateMaintenanceSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid maintenance payload' });
  }
  const maintenances = await readMaintenances();
  const maintenance = maintenances.find((item) => item.id === id);
  if (!maintenance) {
    throw createError({ statusCode: 404, statusMessage: 'Maintenance not found' });
  }
  maintenance.serviceId = parsed.data.serviceId;
  maintenance.title = parsed.data.title;
  maintenance.message = parsed.data.message;
  maintenance.startedAt = new Date(parsed.data.startedAt).toISOString();
  maintenance.endsAt = new Date(parsed.data.endsAt).toISOString();
  await writeMaintenances(maintenances);
  return maintenance;
});
