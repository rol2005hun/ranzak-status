import type {
  Incident,
  Maintenance,
  MonitorConfig
} from '~~/app/features/status/types/status.types';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildStatusFeedXml(
  incidents: Incident[],
  maintenances: Maintenance[],
  monitors: MonitorConfig[],
  siteUrl: string = 'https://status.ranzak.dev'
): string {
  const base = siteUrl.replace(/\/+$/, '');

  const serviceName = (id: string): string => monitors.find((item) => item.id === id)?.name ?? id;

  const incidentItems = incidents.map((incident) => {
    const latest = incident.updates.at(-1);
    const statusLabel = incident.resolvedAt ? 'Resolved' : incident.severity.toUpperCase();
    const link = `${base}/service/${encodeURIComponent(incident.serviceId)}#incident-${encodeURIComponent(incident.id)}`;
    const pubDate = new Date(latest?.timestamp ?? incident.startedAt).toUTCString();
    const description = latest?.message ?? incident.title;

    return {
      sortKey: latest?.timestamp ?? incident.startedAt,
      xml: `    <item>
      <title>${escapeXml(`[${statusLabel}] ${serviceName(incident.serviceId)}: ${incident.title}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(`incident:${incident.id}:${latest?.id ?? 'open'}`)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(description)}</description>
    </item>`
    };
  });

  const maintenanceItems = maintenances.map((item) => {
    const link = `${base}/service/${encodeURIComponent(item.serviceId)}#maintenance-${encodeURIComponent(item.id)}`;
    const pubDate = new Date(item.createdAt).toUTCString();
    const windowText = `${item.startedAt} – ${item.endsAt}`;

    return {
      sortKey: item.createdAt,
      xml: `    <item>
      <title>${escapeXml(`[MAINTENANCE] ${serviceName(item.serviceId)}: ${item.title}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(`maintenance:${item.id}`)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(`${windowText} — ${item.message}`)}</description>
    </item>`
    };
  });

  const allItems = [...incidentItems, ...maintenanceItems]
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
    .slice(0, 50)
    .map((entry) => entry.xml)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>ranzak.dev status</title>
    <link>${escapeXml(base)}</link>
    <description>Live status, incidents, and scheduled maintenance for ranzak.dev services.</description>
    <atom:link href="${escapeXml(`${base}/api/feed.xml`)}" rel="self" type="application/rss+xml"/>
${allItems}
  </channel>
</rss>`;
}
