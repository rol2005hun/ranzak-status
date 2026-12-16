import { buildStatusPayload } from '~~/server/utils/statusPayload';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=15, stale-while-revalidate=60');
  return buildStatusPayload();
});
