import { isSafeWebhookUrl, subscribeWebhook } from '~~/server/utils/webhooks';

export default defineEventHandler(async (event) => {
  const body = await readBody<{ url?: unknown }>(event);
  const url = typeof body?.url === 'string' ? body.url.trim() : '';

  if (!url || !isSafeWebhookUrl(url)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A valid public HTTPS webhook URL is required'
    });
  }

  return subscribeWebhook(url);
});
