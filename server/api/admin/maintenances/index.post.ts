import { randomUUID } from 'node:crypto';

import { assertAdmin } from '~~/server/utils/adminAuth';
import { createMaintenanceSchema } from '~~/server/utils/adminSchemas';
import { notifyMaintenanceScheduled } from '~~/server/utils/discord';
import { readMaintenances, writeMaintenances } from '~~/server/utils/statusStore';

import type { Maintenance } from '~~/app/features/status/types/status.types';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const parsed = createMaintenanceSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid maintenance payload' });
  }
  const maintenance: Maintenance = {
    id: randomUUID(),
    serviceId: parsed.data.serviceId,
    title: parsed.data.title,
    message: parsed.data.message,
    startedAt: new Date(parsed.data.startedAt).toISOString(),
    endsAt: new Date(parsed.data.endsAt).toISOString(),
    createdAt: new Date().toISOString()
  };
  const maintenances = await readMaintenances();
  maintenances.push(maintenance);
  await writeMaintenances(maintenances);
  await notifyMaintenanceScheduled(maintenance);
  return maintenance;
});
