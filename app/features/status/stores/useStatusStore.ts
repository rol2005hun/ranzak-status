import type { Incident, Maintenance, StatusPayload } from '../types/status.types';

export const useStatusStore = defineStore('status', () => {
  const payload = ref<StatusPayload | null>(null);

  const isLoaded = computed(() => payload.value !== null);
  const services = computed(() => payload.value?.services ?? []);
  const overall = computed(() => payload.value?.overall ?? 'unknown');
  const generatedAt = computed(() => payload.value?.generatedAt ?? null);
  const stats = computed(() => payload.value?.stats ?? null);
  const checkIntervalSeconds = computed(() => payload.value?.checkIntervalSeconds ?? 60);
  const incidents = computed<Incident[]>(() => payload.value?.incidents ?? []);
  const activeIncidents = computed(() =>
    incidents.value.filter((incident) => incident.resolvedAt === null)
  );
  const pastIncidents = computed(() =>
    incidents.value.filter((incident) => incident.resolvedAt !== null)
  );

  const maintenances = computed<Maintenance[]>(() => payload.value?.maintenances ?? []);

  function load(next: StatusPayload): void {
    payload.value = next;
  }

  return {
    payload,
    isLoaded,
    services,
    overall,
    generatedAt,
    stats,
    checkIntervalSeconds,
    incidents,
    activeIncidents,
    pastIncidents,
    maintenances,
    load
  };
});
