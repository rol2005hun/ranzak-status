import { assertAdmin } from '~~/server/utils/adminAuth';
import { notifyTestMessage } from '~~/server/utils/discord';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  const sent = await notifyTestMessage();
  if (!sent) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Discord webhook is not configured'
    });
  }
  return { ok: true };
});
