import { assertAdmin } from '~~/server/utils/adminAuth';
import { readMonitors, writeMonitors } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const id = getRouterParam(event, 'id');
  const monitors = await readMonitors();
  const next = monitors.filter((item) => item.id !== id);
  if (next.length === monitors.length) {
    throw createError({ statusCode: 404, statusMessage: 'Monitor not found' });
  }

  await writeMonitors(next);
  return { deleted: id };
});
