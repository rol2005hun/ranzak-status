<script setup lang="ts">
import type { Maintenance, ServiceStatus } from '@/features/status/types/status.types';

definePageMeta({ layout: 'status' });

type StatusFilter = 'all' | ServiceStatus;

const { t } = useI18n();
const {
  ready,
  services,
  overall,
  generatedAt,
  stats,
  checkIntervalSeconds,
  activeIncidents,
  pastIncidents,
  maintenances
} = useStatus();

await ready;

useHead({ title: t('status.pageTitle') });

const now = useState<number>('status-now', () => Date.now());
const searchQuery = ref('');
const statusFilter = ref<StatusFilter>('all');

const activeAndUpcomingMaintenances = computed(() =>
  maintenances.value.filter((item) => new Date(item.endsAt).getTime() >= now.value)
);

function maintenanceForService(serviceId: string): Maintenance | null {
  return activeAndUpcomingMaintenances.value.find((item) => item.serviceId === serviceId) ?? null;
}

const filterOptions = computed(() => [
  { key: 'all' as StatusFilter, label: t('status.filter.all'), count: services.value.length },
  {
    key: 'operational' as StatusFilter,
    label: t('status.state.operational'),
    count: services.value.filter((service) => service.status === 'operational').length
  },
  {
    key: 'degraded' as StatusFilter,
    label: t('status.state.degraded'),
    count: services.value.filter((service) => service.status === 'degraded').length
  },
  {
    key: 'outage' as StatusFilter,
    label: t('status.state.outage'),
    count: services.value.filter((service) => service.status === 'outage').length
  }
]);

const filteredServices = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  return services.value.filter((service) => {
    const matchesStatus = statusFilter.value === 'all' || service.status === statusFilter.value;
    const matchesQuery =
      query.length === 0 ||
      service.name.toLowerCase().includes(query) ||
      service.description.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });
});

function clearFilters(): void {
  searchQuery.value = '';
  statusFilter.value = 'all';
}
</script>

<template>
  <div class="page">
    <StatusHero
      :overall="overall"
      :generated-at="generatedAt"
      :stats="stats"
      :interval-seconds="checkIntervalSeconds" />

    <StatusMaintenanceList :maintenances="activeAndUpcomingMaintenances" :services="services" />

    <section class="page__section">
      <header class="page__toolbar">
        <div class="page__head">
          <h2 class="page__heading">{{ $t('status.servicesTitle') }}</h2>
          <span v-if="services.length > 0" class="page__count">{{ services.length }}</span>
        </div>

        <div v-if="services.length > 0" class="page__controls">
          <div class="page__filters" role="group" :aria-label="$t('status.filter.label')">
            <button
              v-for="option in filterOptions"
              :key="option.key"
              type="button"
              class="page__chip"
              :class="[
                `page__chip--${option.key}`,
                { 'page__chip--active': statusFilter === option.key }
              ]"
              :aria-pressed="statusFilter === option.key"
              @click="statusFilter = option.key">
              <span>{{ option.label }}</span>
              <span class="page__chip-count">{{ option.count }}</span>
            </button>
          </div>

          <label class="page__search">
            <AppIcon name="ph:magnifying-glass" size="0.9rem" class="page__search-icon" />
            <input
              v-model="searchQuery"
              type="search"
              class="page__search-input"
              :placeholder="$t('status.filter.searchPlaceholder')"
              :aria-label="$t('status.filter.searchPlaceholder')" />
            <button
              v-if="searchQuery.length > 0"
              type="button"
              class="page__search-clear"
              :aria-label="$t('status.filter.clear')"
              @click="searchQuery = ''">
              <AppIcon name="ph:x" size="0.8rem" />
            </button>
          </label>
        </div>
      </header>

      <div v-if="services.length === 0" class="page__services">
        <StatusServiceSkeleton v-for="n in 4" :key="n" />
      </div>
      <div v-else-if="filteredServices.length > 0" class="page__services">
        <StatusServiceCard
          v-for="service in filteredServices"
          :key="service.id"
          :service="service"
          :maintenance="maintenanceForService(service.id)" />
      </div>
      <div v-else class="page__empty">
        <p>{{ $t('status.filter.noResults') }}</p>
        <button type="button" class="page__reset" @click="clearFilters">
          {{ $t('status.filter.clear') }}
        </button>
      </div>
    </section>

    <StatusIncidentList :active="activeIncidents" :past="pastIncidents" :services="services" />
  </div>
</template>

<style scoped lang="scss">
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);

  &__section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: center;
    justify-content: space-between;
  }

  &__head {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__heading {
    font-size: var(--text-lg);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__count {
    min-width: 1.375rem;
    padding: 0 var(--space-2);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    line-height: 1.375rem;
    color: var(--color-text-secondary);
    text-align: center;
    background: var(--color-surface-hover);
    border-radius: var(--radius-full);
  }

  &__controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    align-items: center;
  }

  &__chip {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    height: 2rem;
    padding: 0 var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    transition:
      color var(--transition-fast),
      background var(--transition-fast),
      border-color var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }

    &--active {
      color: var(--color-text-primary);
      background: var(--color-surface);
      border-color: var(--color-text-secondary);
    }

    &--operational#{&}--active {
      color: var(--color-success);
      border-color: color-mix(in srgb, var(--color-success) 45%, var(--color-border));
    }

    &--degraded#{&}--active {
      color: var(--color-warning);
      border-color: color-mix(in srgb, var(--color-warning) 45%, var(--color-border));
    }

    &--outage#{&}--active {
      color: var(--color-danger);
      border-color: color-mix(in srgb, var(--color-danger) 45%, var(--color-border));
    }
  }

  &__chip-count {
    font-variant-numeric: tabular-nums;
    opacity: 0.75;
  }

  &__search {
    position: relative;
    display: inline-flex;
    align-items: center;
  }

  &__search-icon {
    position: absolute;
    left: var(--space-3);
    color: var(--color-text-secondary);
    pointer-events: none;
  }

  &__search-input {
    width: 14rem;
    height: 2rem;
    padding: 0 var(--space-6) 0 2rem;
    font-size: var(--text-xs);
    color: var(--color-text-primary);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    transition:
      border-color var(--transition-fast),
      box-shadow var(--transition-fast);

    &::placeholder {
      color: var(--color-text-secondary);
    }

    &:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-ring);
    }

    &::-webkit-search-cancel-button {
      display: none;
    }
  }

  &__search-clear {
    position: absolute;
    right: var(--space-2);
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: var(--radius-full);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }
  }

  &__services {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-4);
  }

  &__empty {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: center;
    padding: var(--space-8) var(--space-5);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-lg);
  }

  &__reset {
    padding: var(--space-1) var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    cursor: pointer;
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &:hover {
      background: var(--color-surface);
    }
  }
}

@media (max-width: 1179px) {
  .page__services {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .page__services {
    grid-template-columns: 1fr;
  }

  .page__controls,
  .page__search,
  .page__search-input {
    width: 100%;
  }
}
</style>
