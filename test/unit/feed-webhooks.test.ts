import { describe, expect, it } from 'vitest';

import { buildStatusFeedXml } from '../../server/utils/rssFeed';
import { isSafeWebhookUrl } from '../../server/utils/webhooks';

import type {
  Incident,
  Maintenance,
  MonitorConfig
} from '../../app/features/status/types/status.types';

const monitors: MonitorConfig[] = [
  {
    id: 'kube',
    name: 'Kube & Panel',
    url: 'https://kube.ranzak.dev',
    description: 'kube.ranzak.dev',
    icon: 'ph:stack',
    group: 'core'
  }
];

describe('rssFeed', () => {
  it('builds valid RSS 2.0 XML with escaped incidents and maintenances', () => {
    const incidents: Incident[] = [
      {
        id: 'inc-1',
        serviceId: 'kube',
        title: 'Timeout <504>',
        severity: 'outage',
        startedAt: '2026-12-16T10:00:00.000Z',
        resolvedAt: null,
        automatic: true,
        updates: [
          {
            id: 'u-1',
            timestamp: '2026-12-16T10:02:00.000Z',
            phase: 'investigating',
            message: 'Investigating upstream timeout.'
          }
        ]
      }
    ];

    const maintenances: Maintenance[] = [
      {
        id: 'm-1',
        serviceId: 'kube',
        title: 'Kernel upgrade',
        message: 'Short reboot.',
        startedAt: '2026-12-17T02:00:00.000Z',
        endsAt: '2026-12-17T02:30:00.000Z',
        createdAt: '2026-12-16T09:00:00.000Z'
      }
    ];

    const xml = buildStatusFeedXml(incidents, maintenances, monitors);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('Kube &amp; Panel: Timeout &lt;504&gt;');
    expect(xml).toContain('[MAINTENANCE] Kube &amp; Panel: Kernel upgrade');
    expect(xml).toContain('https://status.ranzak.dev/api/feed.xml');
  });
});

describe('isSafeWebhookUrl', () => {
  it('accepts public HTTPS URLs and rejects unsafe/private ones', () => {
    expect(isSafeWebhookUrl('https://hooks.example.com/status')).toBe(true);
    expect(isSafeWebhookUrl('http://hooks.example.com/status')).toBe(false);
    expect(isSafeWebhookUrl('https://localhost/hook')).toBe(false);
    expect(isSafeWebhookUrl('https://127.0.0.1/hook')).toBe(false);
    expect(isSafeWebhookUrl('https://192.168.1.10/hook')).toBe(false);
    expect(isSafeWebhookUrl('not-a-url')).toBe(false);
  });
});
