import { assertAdmin } from '~~/server/utils/adminAuth';
import { createMonitorSchema } from '~~/server/utils/adminSchemas';
import { readMonitors, writeMonitors } from '~~/server/utils/statusStore';

import type { MonitorConfig } from '~~/app/features/status/types/status.types';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const parsed = createMonitorSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message });
  }

  const monitors = await readMonitors();
  if (monitors.some((item) => item.id === parsed.data.id)) {
    throw createError({ statusCode: 409, statusMessage: 'Monitor ID already exists' });
  }

  const created: MonitorConfig = { ...parsed.data };
  await writeMonitors([...monitors, created]);
  setResponseStatus(event, 201);
  return created;
});
