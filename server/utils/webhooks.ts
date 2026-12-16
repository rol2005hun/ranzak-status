import { randomUUID } from 'node:crypto';

import { getMongoDb } from '~~/server/utils/mongo';

export interface WebhookSubscription {
  id: string;
  url: string;
  createdAt: string;
}

export interface WebhookEventPayload {
  event: 'incident.opened' | 'incident.updated' | 'maintenance.scheduled';
  timestamp: string;
  data: unknown;
}

const WEBHOOKS_KEY = 'webhooks';
const WEBHOOKS_COLLECTION = 'status_webhooks';
const PRIVATE_HOST_PATTERN =
  /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/i;

export function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (PRIVATE_HOST_PATTERN.test(parsed.hostname)) return false;
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export async function readWebhooks(): Promise<WebhookSubscription[]> {
  const db = await getMongoDb();
  if (db) {
    const doc = await db
      .collection<{ _id: string; items: WebhookSubscription[] }>(WEBHOOKS_COLLECTION)
      .findOne({ _id: 'all' });
    return doc?.items ?? [];
  }
  const stored = await useStorage('status').getItem<WebhookSubscription[]>(WEBHOOKS_KEY);
  return stored ?? [];
}

async function writeWebhooks(items: WebhookSubscription[]): Promise<void> {
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<{ _id: string; items: WebhookSubscription[] }>(WEBHOOKS_COLLECTION)
      .updateOne({ _id: 'all' }, { $set: { items } }, { upsert: true });
    return;
  }
  await useStorage('status').setItem(WEBHOOKS_KEY, items);
}

export async function subscribeWebhook(url: string): Promise<WebhookSubscription> {
  const normalized = url.trim();
  const list = await readWebhooks();
  const existing = list.find((item) => item.url === normalized);
  if (existing) return existing;

  const created: WebhookSubscription = {
    id: randomUUID(),
    url: normalized,
    createdAt: new Date().toISOString()
  };
  await writeWebhooks([...list, created]);
  return created;
}

export async function dispatchWebhookEvent(payload: WebhookEventPayload): Promise<void> {
  const list = await readWebhooks();
  if (list.length === 0) return;

  await Promise.allSettled(
    list.map((sub) =>
      fetch(sub.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: AbortSignal.timeout(5_000),
        body: JSON.stringify(payload)
      })
    )
  );
}
