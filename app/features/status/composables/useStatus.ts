import type { StatusPayload } from '../types/status.types';

const REFRESH_INTERVAL_MS = 60_000;

export function useStatus() {
  const store = useStatusStore();

  const asyncData = useLazyAsyncData<StatusPayload>(
    'status-payload',
    () => $fetch<StatusPayload>('/api/status'),
    { server: false }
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

  return {
    services: computed(() => store.services),
    overall: computed(() => store.overall),
    generatedAt: computed(() => store.generatedAt),
    stats: computed(() => store.stats),
    checkIntervalSeconds: computed(() => store.checkIntervalSeconds),
    activeIncidents: computed(() => store.activeIncidents),
    pastIncidents: computed(() => store.pastIncidents),
    maintenances: computed(() => store.maintenances),
    isLoaded: computed(() => store.isLoaded),
    isLoading: computed(() => !store.isLoaded && !asyncData.error.value),
    isRefreshing: computed(() => asyncData.status.value === 'pending'),
    error: asyncData.error,
    refresh: asyncData.refresh
  };
}
