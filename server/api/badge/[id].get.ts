import { buildStatusPayload } from '~~/server/utils/statusPayload';
import { readMonitors } from '~~/server/utils/statusStore';

import type { ServiceStatus } from '~~/app/features/status/types/status.types';

const STATUS_META: Record<ServiceStatus, { label: string; color: string }> = {
  operational: { label: 'operational', color: '#16a34a' },
  degraded: { label: 'degraded', color: '#d97706' },
  outage: { label: 'outage', color: '#dc2626' },
  unknown: { label: 'no data', color: '#6b7280' }
};

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function estimateWidth(text: string): number {
  return Math.max(46, Math.round(text.length * 6.8 + 18));
}

const OVERALL_LABELS: Record<ServiceStatus, string> = {
  operational: 'all operational',
  degraded: 'some degraded',
  outage: 'outage',
  unknown: 'no data'
};

export default defineEventHandler(async (event) => {
  const rawId = getRouterParam(event, 'id') ?? '';
  const id = rawId.replace(/\.svg$/i, '');
  const payload = await buildStatusPayload();

  if (id === 'overall') {
    const meta = STATUS_META[payload.overall];
    const leftRaw = 'ranzak.dev';
    const rightRaw = OVERALL_LABELS[payload.overall];
    const leftText = escapeXml(leftRaw);
    const rightText = escapeXml(rightRaw);
    const leftWidth = estimateWidth(leftRaw);
    const rightWidth = estimateWidth(rightRaw);
    const totalWidth = leftWidth + rightWidth;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${leftText}: ${rightText}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".08"/>
    <stop offset="1" stop-opacity=".12"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="4" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#18181b"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${meta.color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftWidth / 2}" y="14" font-weight="500">${leftText}</text>
    <text x="${leftWidth + rightWidth / 2}" y="14" font-weight="600">${rightText}</text>
  </g>
</svg>`;

    setHeader(event, 'content-type', 'image/svg+xml; charset=utf-8');
    setHeader(event, 'cache-control', 'no-cache, max-age=30');
    return svg;
  }

  const monitors = await readMonitors();
  const monitor = monitors.find((item) => item.id === id);
  if (!monitor) {
    throw createError({ statusCode: 404, statusMessage: 'Service not found' });
  }

  const service = payload.services.find((item) => item.id === monitor.id);
  const status: ServiceStatus = service?.status ?? 'unknown';
  const meta = STATUS_META[status];

  const leftText = escapeXml(monitor.name);
  const rightText = escapeXml(meta.label);
  const leftWidth = estimateWidth(monitor.name);
  const rightWidth = estimateWidth(meta.label);
  const totalWidth = leftWidth + rightWidth;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${leftText}: ${rightText}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".08"/>
    <stop offset="1" stop-opacity=".12"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="4" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#18181b"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${meta.color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftWidth / 2}" y="14" font-weight="500">${leftText}</text>
    <text x="${leftWidth + rightWidth / 2}" y="14" font-weight="600">${rightText}</text>
  </g>
</svg>`;

  setHeader(event, 'content-type', 'image/svg+xml; charset=utf-8');
  setHeader(event, 'cache-control', 'no-cache, max-age=30');
  return svg;
});
