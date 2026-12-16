import { assertAdmin } from '~~/server/utils/adminAuth';
import { readMonitors } from '~~/server/utils/statusStore';

export default defineEventHandler((event) => {
  assertAdmin(event);
  return readMonitors();
});
