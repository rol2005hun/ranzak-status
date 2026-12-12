import { timingSafeEqual } from 'node:crypto';

import { buildStatusPayload } from '~~/server/utils/statusPayload';
import { runAllChecks } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  const { cronSecret } = useRuntimeConfig(event);
  if (cronSecret) {
    const header = getHeader(event, 'authorization') ?? '';
    const query = getQuery(event);
    const candidate = header ? header.replace(/^Bearer\s+/i, '') : String(query.secret ?? '');
    const provided = Buffer.from(candidate);
    const expected = Buffer.from(cronSecret);
    const valid = provided.length === expected.length && timingSafeEqual(provided, expected);
    if (!valid) {
      throw createError({ statusCode: 401, statusMessage: 'Invalid cron secret' });
    }
  }

  await runAllChecks();
  const payload = await buildStatusPayload();
  return { ok: true, overall: payload.overall, generatedAt: payload.generatedAt };
});
