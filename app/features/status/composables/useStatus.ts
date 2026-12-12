import type { StatusPayload } from '../types/status.types';

const REFRESH_INTERVAL_MS = 60_000;

export function useStatus() {
  const store = useStatusStore();

  const asyncData = useAsyncData<StatusPayload>('status-payload', () =>
    $fetch<StatusPayload>('/api/status')
  );

  watch(
    asyncData.data,
    (next) => {
      if (next) store.load(next);
    },
    { immediate: true }
  );

  if (import.meta.client) {
    useIntervalFn(() => {
      void asyncData.refresh();
    }, REFRESH_INTERVAL_MS);
  }

  const ready = asyncData.then((res) => {
    if (res.data.value) store.load(res.data.value);
  });

  return {
    ready,
    services: computed(() => store.services),
    overall: computed(() => store.overall),
    generatedAt: computed(() => store.generatedAt),
    stats: computed(() => store.stats),
    checkIntervalSeconds: computed(() => store.checkIntervalSeconds),
    activeIncidents: computed(() => store.activeIncidents),
    pastIncidents: computed(() => store.pastIncidents),
    maintenances: computed(() => store.maintenances),
    isLoaded: computed(() => store.isLoaded),
    isRefreshing: computed(() => asyncData.status.value === 'pending'),
    refresh: asyncData.refresh
  };
}
