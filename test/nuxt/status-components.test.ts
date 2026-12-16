import { describe, it, expect } from 'vitest';
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime';

import StatusHero from '@/features/status/components/StatusHero.vue';
import StatusIncidentCard from '@/features/status/components/StatusIncidentCard.vue';
import StatusIncidentList from '@/features/status/components/StatusIncidentList.vue';
import StatusMaintenanceList from '@/features/status/components/StatusMaintenanceList.vue';
import StatusServiceCard from '@/features/status/components/StatusServiceCard.vue';
import StatusServiceDetailChart from '@/features/status/components/StatusServiceDetailChart.vue';
import StatusSparkline from '@/features/status/components/StatusSparkline.vue';
import StatusThemePicker from '@/features/status/components/StatusThemePicker.vue';
import StatusUptimeBar from '@/features/status/components/StatusUptimeBar.vue';

import type {
  DayBar,
  Incident,
  LatencyPoint,
  Maintenance,
  ServiceSummary
} from '@/features/status/types/status.types';

mockNuxtImport('useI18n', () => {
  return () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
    locale: ref('en')
  });
});

const baseService: ServiceSummary = {
  id: 'kube',
  name: 'Kube',
  url: 'https://kube.ranzak.dev',
  description: 'kube.ranzak.dev',
  icon: 'https://i.imgur.com/kube.png',
  group: 'core',
  status: 'operational',
  latencyMs: 120,
  statusCode: 200,
  lastError: null,
  avgLatencyMs: 150,
  maxLatencyMs: 300,
  uptime: 99.9,
  uptime7: 100,
  uptime30: 99.9,
  totalChecks: 500,
  trackedSince: '2026-11-01',
  lastIncidentAt: null,
  incidentCount: 0,
  lastCheckedAt: '2026-12-12T20:00:00.000Z',
  latencySeries: [100, 120, 140],
  days: [
    { date: '2026-12-10', status: 'operational', uptime: 100, downMinutes: 0 },
    { date: '2026-12-11', status: 'degraded', uptime: 95, downMinutes: 5 },
    { date: '2026-12-12', status: 'unknown', uptime: null, downMinutes: 0 }
  ]
};

describe('StatusHero', () => {
  it('renders overall tone, stats and timestamp', async () => {
    const wrapper = await mountSuspended(StatusHero, {
      props: {
        overall: 'operational',
        generatedAt: '2026-12-12T20:00:00.000Z',
        stats: {
          uptime: 99.5,
          avgLatencyMs: 180,
          incidentCount: 2,
          activeCount: 0,
          checkedServices: 4
        },
        intervalSeconds: 60
      }
    });
    expect(wrapper.classes()).toContain('hero--operational');
    expect(wrapper.find('.hero__meta').exists()).toBe(true);
    expect(wrapper.text()).toContain('99.50%');
  });

  it('handles missing stats and timestamp', async () => {
    const wrapper = await mountSuspended(StatusHero, {
      props: {
        overall: 'unknown',
        generatedAt: null,
        stats: null,
        intervalSeconds: 60
      }
    });
    expect(wrapper.classes()).toContain('hero--unknown');
    expect(wrapper.find('.hero__meta').exists()).toBe(false);
  });
});

describe('StatusServiceCard', () => {
  it('renders logo image and links to detail page', async () => {
    const wrapper = await mountSuspended(StatusServiceCard, {
      props: { service: baseService }
    });
    expect(wrapper.find('img.service__logo').attributes('src')).toBe(
      'https://i.imgur.com/kube.png'
    );
    expect(wrapper.find('a.service__name-link').attributes('href')).toBe('/service/kube');
    expect(wrapper.find('.service__error').exists()).toBe(false);
  });

  it('renders icon fallback, error banner and maintenance notice', async () => {
    const maintenance: Maintenance = {
      id: 'm1',
      serviceId: 'kube',
      title: 'Kernel update',
      message: 'Brief restart.',
      startedAt: '2026-12-15T10:00:00.000Z',
      endsAt: '2026-12-15T11:00:00.000Z',
      createdAt: '2026-12-12T10:00:00.000Z'
    };
    const wrapper = await mountSuspended(StatusServiceCard, {
      props: {
        service: {
          ...baseService,
          icon: 'ph:stack',
          status: 'outage',
          lastError: 'HTTP 530',
          latencyMs: null,
          statusCode: null,
          lastIncidentAt: '2026-12-11T10:00:00.000Z'
        },
        maintenance
      }
    });
    expect(wrapper.find('img.service__logo').exists()).toBe(false);
    expect(wrapper.find('.service__error').text()).toContain('HTTP 530');
    expect(wrapper.find('.service__maintenance').text()).toContain('Kernel update');
  });
});

describe('StatusUptimeBar', () => {
  it('renders all day statuses and optional summary', async () => {
    const days: DayBar[] = [
      { date: '2026-12-09', status: 'operational', uptime: 100, downMinutes: 0 },
      { date: '2026-12-10', status: 'outage', uptime: 80, downMinutes: 120 },
      { date: '2026-12-11', status: 'unknown', uptime: null, downMinutes: 0 }
    ];
    const wrapper = await mountSuspended(StatusUptimeBar, {
      props: { days, summary: '93.33%' }
    });
    expect(wrapper.findAll('.uptime__bar')).toHaveLength(3);
    expect(wrapper.find('.uptime__bar--operational').attributes('aria-label')).toContain(
      'dayTooltipUp'
    );
    expect(wrapper.find('.uptime__bar--outage').attributes('aria-label')).toContain(
      'dayTooltipDown'
    );
    expect(wrapper.find('.uptime__bar--unknown').attributes('aria-label')).toContain(
      'dayTooltipEmpty'
    );
    expect(wrapper.find('.uptime__summary').text()).toBe('93.33%');
  });
});

describe('StatusSparkline', () => {
  it('renders empty baseline when fewer than two values', async () => {
    const wrapper = await mountSuspended(StatusSparkline, {
      props: { series: [100] }
    });
    expect(wrapper.find('.sparkline__empty').exists()).toBe(true);
    expect(wrapper.find('.sparkline__line').exists()).toBe(false);
  });

  it('renders polyline and area when two or more values', async () => {
    const wrapper = await mountSuspended(StatusSparkline, {
      props: { series: [50, 100, 75] }
    });
    expect(wrapper.find('.sparkline__line').exists()).toBe(true);
    expect(wrapper.find('.sparkline__area').exists()).toBe(true);
  });
});

describe('StatusServiceDetailChart', () => {
  it('renders empty line when fewer than two points', async () => {
    const wrapper = await mountSuspended(StatusServiceDetailChart, {
      props: { points: [] }
    });
    expect(wrapper.find('.detail-chart__empty').exists()).toBe(true);
  });

  it('shows tooltip on pointer move and hides on leave', async () => {
    const points: LatencyPoint[] = [
      { timestamp: '2026-12-12T10:00:00.000Z', latencyMs: 120, state: 'up' },
      { timestamp: '2026-12-12T10:01:00.000Z', latencyMs: 240, state: 'up' },
      { timestamp: '2026-12-12T10:02:00.000Z', latencyMs: null, state: 'down' }
    ];
    const wrapper = await mountSuspended(StatusServiceDetailChart, {
      props: { points }
    });
    expect(wrapper.findAll('.detail-chart__y-axis span')).toHaveLength(3);
    const plot = wrapper.find('.detail-chart__plot');
    Object.defineProperty(plot.element, 'getBoundingClientRect', {
      value: () => ({ left: 0, width: 200, top: 0, height: 100 })
    });
    await plot.trigger('pointermove', { clientX: 100 });
    expect(wrapper.find('.detail-chart__tooltip').exists()).toBe(true);
    await plot.trigger('pointermove', { clientX: 190 });
    expect(wrapper.find('.detail-chart__tooltip--left').exists()).toBe(true);
    await plot.trigger('pointerleave');
    expect(wrapper.find('.detail-chart__tooltip').exists()).toBe(false);
  });
});

describe('StatusMaintenanceList', () => {
  it('hides section when empty', async () => {
    const wrapper = await mountSuspended(StatusMaintenanceList, {
      props: { maintenances: [], services: [baseService] }
    });
    expect(wrapper.find('section').exists()).toBe(false);
  });

  it('distinguishes scheduled and in-progress maintenances', async () => {
    const items: Maintenance[] = [
      {
        id: 'm-active',
        serviceId: 'kube',
        title: 'Active work',
        message: 'Running now.',
        startedAt: new Date(Date.now() - 60_000).toISOString(),
        endsAt: new Date(Date.now() + 60_000).toISOString(),
        createdAt: new Date(Date.now() - 120_000).toISOString()
      },
      {
        id: 'm-future',
        serviceId: 'unknown-svc',
        title: 'Future work',
        message: 'Planned soon.',
        startedAt: new Date(Date.now() + 3_600_000).toISOString(),
        endsAt: new Date(Date.now() + 7_200_000).toISOString(),
        createdAt: new Date().toISOString()
      }
    ];
    const wrapper = await mountSuspended(StatusMaintenanceList, {
      props: { maintenances: items, services: [baseService] }
    });
    expect(wrapper.find('.maintenance__badge--inProgress').exists()).toBe(true);
    expect(wrapper.find('.maintenance__badge--scheduled').exists()).toBe(true);
    expect(wrapper.text()).toContain('unknown-svc');
  });
});

describe('StatusIncidentCard and StatusIncidentList', () => {
  const autoIncident: Incident = {
    id: 'inc-auto',
    serviceId: 'kube',
    title: 'Kube is unreachable',
    severity: 'outage',
    startedAt: '2026-12-11T20:00:00.000Z',
    resolvedAt: null,
    automatic: true,
    updates: [
      {
        id: 'u1',
        timestamp: '2026-12-11T20:01:00.000Z',
        phase: 'investigating',
        message: 'Automatic monitoring detected 3 consecutive failed checks (HTTP 530).'
      },
      {
        id: 'u2',
        timestamp: '2026-12-11T20:10:00.000Z',
        phase: 'resolved',
        message: 'The service is responding normally again.'
      }
    ]
  };

  it('localizes automatic incident title and messages', async () => {
    const wrapper = await mountSuspended(StatusIncidentCard, {
      props: { incident: autoIncident, serviceName: 'Kube' }
    });
    expect(wrapper.text()).toContain('status.incidents.autoTitle');
    expect(wrapper.text()).toContain('status.incidents.autoDetected');
    expect(wrapper.text()).toContain('status.incidents.autoResolved');
  });

  it('shows empty state when no incidents', async () => {
    const wrapper = await mountSuspended(StatusIncidentList, {
      props: { active: [], past: [], services: [baseService] }
    });
    expect(wrapper.find('.incidents__empty').exists()).toBe(true);
  });

  it('toggles past incidents visibility when more than four', async () => {
    const past: Incident[] = Array.from({ length: 6 }, (_, index) => ({
      ...autoIncident,
      id: `past-${index}`,
      automatic: false,
      title: `Past incident ${index}`,
      resolvedAt: '2026-12-11T21:00:00.000Z'
    }));
    const wrapper = await mountSuspended(StatusIncidentList, {
      props: { active: [], past, services: [baseService] }
    });
    expect(wrapper.findAll('.incident')).toHaveLength(4);
    await wrapper.find('.incidents__more').trigger('click');
    expect(wrapper.findAll('.incident')).toHaveLength(6);
    await wrapper.find('.incidents__more').trigger('click');
    expect(wrapper.findAll('.incident')).toHaveLength(4);
  });
});

describe('StatusThemePicker', () => {
  it('opens popup and selects a theme', async () => {
    const wrapper = await mountSuspended(StatusThemePicker);
    expect(wrapper.find('.picker__popup').exists()).toBe(false);
    await wrapper.find('.picker__trigger').trigger('click');
    expect(wrapper.find('.picker__popup').exists()).toBe(true);
    const options = wrapper.findAll('.picker__option');
    expect(options.length).toBeGreaterThan(1);
    await options[1]?.trigger('click');
    expect(wrapper.find('.picker__popup').exists()).toBe(false);
  });
});
