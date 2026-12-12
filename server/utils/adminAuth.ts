import { timingSafeEqual } from 'node:crypto';

import type { H3Event } from 'h3';

export function assertAdmin(event: H3Event): void {
  const { adminToken } = useRuntimeConfig(event);
  if (!adminToken) {
    throw createError({ statusCode: 503, statusMessage: 'Admin token is not configured' });
  }
  const header = getHeader(event, 'authorization') ?? '';
  const provided = Buffer.from(header.replace(/^Bearer\s+/i, ''));
  const expected = Buffer.from(adminToken);
  const valid = provided.length === expected.length && timingSafeEqual(provided, expected);
  if (!valid) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid admin token' });
  }
}
