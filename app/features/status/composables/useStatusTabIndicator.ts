import type { ServiceStatus } from '../types/status.types';

const STATUS_DOT_COLOR: Record<ServiceStatus, string> = {
  operational: '#3dd68c',
  degraded: '#f5b544',
  outage: '#f26d6d',
  unknown: '#71717a'
};

function buildFaviconHref(status: ServiceStatus): string {
  const color = STATUS_DOT_COLOR[status];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#121215"/><circle cx="16" cy="16" r="8" fill="${color}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function useStatusTabIndicator(): void {
  const store = useStatusStore();
  const { t } = useI18n();

  const outageCount = computed(
    () => store.services.filter((service) => service.status === 'outage').length
  );
  const degradedCount = computed(
    () => store.services.filter((service) => service.status === 'degraded').length
  );

  const titleTemplate = computed<string>(() => {
    if (!store.isLoaded) return '%s | ranzak.dev status';
    if (outageCount.value > 0) {
      return `(${outageCount.value} ${t('status.state.outage')}) %s | ranzak.dev status`;
    }
    if (degradedCount.value > 0) {
      return `(${degradedCount.value} ${t('status.state.degraded')}) %s | ranzak.dev status`;
    }
    return '%s | ranzak.dev status';
  });

  const faviconHref = computed<string>(() => buildFaviconHref(store.overall));

  useHead({
    titleTemplate,
    link: [
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: faviconHref
      },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: 'ranzak.dev status',
        href: '/api/feed.xml'
      }
    ]
  });
}
