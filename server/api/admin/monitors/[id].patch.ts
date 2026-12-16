import { assertAdmin } from '~~/server/utils/adminAuth';
import { updateMonitorSchema } from '~~/server/utils/adminSchemas';
import { readMonitors, writeMonitors } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const parsed = updateMonitorSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message });
  }

  const monitors = await readMonitors();
  const target = monitors.find((item) => item.id === id);
  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'Monitor not found' });
  }

  Object.assign(target, parsed.data);
  await writeMonitors(monitors);
  return target;
});
