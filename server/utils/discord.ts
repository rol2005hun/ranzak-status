import { MONITORS } from '~~/server/utils/monitors';
import { dispatchWebhookEvent } from '~~/server/utils/webhooks';

import type { Incident, Maintenance } from '~~/app/features/status/types/status.types';

interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

interface DiscordEmbed {
  title: string;
  description: string;
  color: number;
  url?: string;
  timestamp: string;
  fields?: DiscordEmbedField[];
  footer: { text: string };
}

const COLOR_OUTAGE = 0xf26d6d;
const COLOR_DEGRADED = 0xf5b544;
const COLOR_RESOLVED = 0x3dd68c;
const COLOR_MAINTENANCE = 0x6366f1;

const PHASE_LABELS: Record<string, string> = {
  investigating: 'Investigating',
  identified: 'Identified',
  monitoring: 'Monitoring',
  resolved: 'Resolved'
};

function serviceUrl(serviceId: string): string {
  return `https://status.ranzak.dev/service/${encodeURIComponent(serviceId)}`;
}

function serviceLabel(serviceId: string): string {
  const monitor = MONITORS.find((item) => item.id === serviceId);
  const label = monitor ? `${monitor.name} (${monitor.description})` : serviceId;
  return `[${label}](${serviceUrl(serviceId)})`;
}

async function sendEmbed(embed: DiscordEmbed): Promise<void> {
  const { discordWebhookUrl } = useRuntimeConfig();
  if (!discordWebhookUrl) return;
  try {
    await fetch(discordWebhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(5_000),
      body: JSON.stringify({
        username: 'ranzak.dev status',
        embeds: [embed]
      })
    });
  } catch (error: unknown) {
    console.error('Discord webhook delivery failed:', error);
  }
}

export async function notifyIncidentOpened(incident: Incident): Promise<void> {
  const firstUpdate = incident.updates[0];
  await Promise.allSettled([
    sendEmbed({
      title: incident.title,
      description: firstUpdate?.message ?? '',
      color: incident.severity === 'outage' ? COLOR_OUTAGE : COLOR_DEGRADED,
      url: serviceUrl(incident.serviceId),
      timestamp: incident.startedAt,
      fields: [
        { name: 'Service', value: serviceLabel(incident.serviceId), inline: true },
        {
          name: 'Severity',
          value: incident.severity === 'outage' ? 'Outage' : 'Degraded',
          inline: true
        },
        { name: 'Source', value: incident.automatic ? 'Automatic' : 'Manual', inline: true }
      ],
      footer: { text: 'ranzak.dev status' }
    }),
    dispatchWebhookEvent({
      event: 'incident.opened',
      timestamp: incident.startedAt,
      data: incident
    })
  ]);
}

export async function notifyIncidentUpdate(
  incident: Incident,
  message: string,
  phase: string
): Promise<void> {
  const isResolved = phase === 'resolved';
  const now = new Date().toISOString();
  await Promise.allSettled([
    sendEmbed({
      title: isResolved ? `Resolved: ${incident.title}` : `Update: ${incident.title}`,
      description: message,
      color: isResolved
        ? COLOR_RESOLVED
        : incident.severity === 'outage'
          ? COLOR_OUTAGE
          : COLOR_DEGRADED,
      url: serviceUrl(incident.serviceId),
      timestamp: now,
      fields: [
        { name: 'Service', value: serviceLabel(incident.serviceId), inline: true },
        { name: 'Phase', value: PHASE_LABELS[phase] ?? phase, inline: true }
      ],
      footer: { text: 'ranzak.dev status' }
    }),
    dispatchWebhookEvent({
      event: 'incident.updated',
      timestamp: now,
      data: { incident, phase, message }
    })
  ]);
}

export async function notifyMaintenanceScheduled(maintenance: Maintenance): Promise<void> {
  const startUnix = Math.floor(new Date(maintenance.startedAt).getTime() / 1000);
  const endUnix = Math.floor(new Date(maintenance.endsAt).getTime() / 1000);
  await Promise.allSettled([
    sendEmbed({
      title: `Scheduled maintenance: ${maintenance.title}`,
      description: maintenance.message,
      color: COLOR_MAINTENANCE,
      url: serviceUrl(maintenance.serviceId),
      timestamp: maintenance.createdAt,
      fields: [
        { name: 'Service', value: serviceLabel(maintenance.serviceId), inline: true },
        { name: 'Window', value: `<t:${startUnix}:f> – <t:${endUnix}:t>`, inline: false }
      ],
      footer: { text: 'ranzak.dev status' }
    }),
    dispatchWebhookEvent({
      event: 'maintenance.scheduled',
      timestamp: maintenance.createdAt,
      data: maintenance
    })
  ]);
}

export function notifySslExpiring(
  serviceId: string,
  validTo: string,
  daysRemaining: number
): Promise<void> {
  const expiryUnix = Math.floor(new Date(validTo).getTime() / 1000);
  const expired = daysRemaining <= 0;
  return sendEmbed({
    title: expired ? 'SSL certificate expired' : 'SSL certificate expiring soon',
    description: expired
      ? `The SSL certificate for ${serviceLabel(serviceId)} has expired or is invalid.`
      : `The SSL certificate for ${serviceLabel(serviceId)} expires in **${daysRemaining} days**.`,
    color: expired ? COLOR_OUTAGE : COLOR_DEGRADED,
    url: serviceUrl(serviceId),
    timestamp: new Date().toISOString(),
    fields: [
      { name: 'Service', value: serviceLabel(serviceId), inline: true },
      { name: 'Expires', value: `<t:${expiryUnix}:D>`, inline: true }
    ],
    footer: { text: 'ranzak.dev status' }
  });
}

export async function notifyTestMessage(): Promise<boolean> {
  const { discordWebhookUrl } = useRuntimeConfig();
  if (!discordWebhookUrl) return false;
  await sendEmbed({
    title: 'Test notification',
    description: 'Discord webhook is connected and working properly.',
    color: COLOR_RESOLVED,
    url: 'https://status.ranzak.dev',
    timestamp: new Date().toISOString(),
    footer: { text: 'ranzak.dev status' }
  });
  return true;
}
