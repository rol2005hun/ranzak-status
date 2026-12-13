import { assertAdmin } from '~~/server/utils/adminAuth';
import { runAllChecks } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  assertAdmin(event);
  await runAllChecks();
  return { ok: true };
});
