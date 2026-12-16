import { notifySslExpiring } from '~~/server/utils/discord';
import { inspectSsl } from '~~/server/utils/ssl';
import { readMonitors } from '~~/server/utils/statusStore';

const WARN_THRESHOLD_DAYS = 14;
const ALERT_COOLDOWN_MS = 24 * 3_600_000;

const lastSslAlertAt = new Map<string, number>();

export async function checkSslAlerts(): Promise<void> {
  const now = Date.now();
  const { discordWebhookUrl } = useRuntimeConfig();
  if (!discordWebhookUrl) return;

  const monitors = await readMonitors();

  await Promise.all(
    monitors
      .filter((monitor) => !monitor.paused)
      .map(async (monitor) => {
        const lastSent = lastSslAlertAt.get(monitor.id) ?? 0;
        if (now - lastSent < ALERT_COOLDOWN_MS) return;

        const ssl = await inspectSsl(monitor.url);
        if (!ssl) return;
        if (ssl.valid && ssl.daysRemaining > WARN_THRESHOLD_DAYS) return;

        lastSslAlertAt.set(monitor.id, now);
        await notifySslExpiring(monitor.id, ssl.validTo, ssl.daysRemaining);
      })
  );
}
