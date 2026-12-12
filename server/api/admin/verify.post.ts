import { assertAdmin } from '~~/server/utils/adminAuth';

export default defineEventHandler((event) => {
  assertAdmin(event);
  return { ok: true };
});
