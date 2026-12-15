<script setup lang="ts">
import type { Incident, ServiceSummary } from '../types/status.types';

interface Props {
  active: Incident[];
  past: Incident[];
  services: ServiceSummary[];
  loading?: boolean;
}

const VISIBLE_PAST = 4;

const props = withDefaults(defineProps<Props>(), { loading: false });
const showAll = ref(false);

const visiblePast = computed(() =>
  showAll.value ? props.past : props.past.slice(0, VISIBLE_PAST)
);

function serviceName(id: string): string {
  return props.services.find((service) => service.id === id)?.name ?? id;
}
</script>

<template>
  <section class="incidents">
    <header class="incidents__head">
      <h2 class="incidents__heading">{{ $t('status.incidents.title') }}</h2>
      <AppSkeleton :loading="props.loading" variant="pill" width="1.75rem" height="1.375rem" inline>
        <span class="incidents__count">{{ props.active.length + props.past.length }}</span>
      </AppSkeleton>
    </header>

    <div v-if="props.loading" class="incidents__panel" aria-hidden="true">
      <div v-for="n in 2" :key="n" class="incidents__skeleton-row">
        <div class="incidents__skeleton-top">
          <AppSkeleton variant="text" width="42%" height="0.95rem" />
          <AppSkeleton variant="pill" width="5rem" height="1.25rem" />
        </div>
        <AppSkeleton variant="text" width="30%" height="0.75rem" />
        <AppSkeleton variant="text" :lines="2" width="85%" height="0.8rem" />
      </div>
    </div>

    <div v-else-if="props.active.length + props.past.length > 0" class="incidents__panel">
      <StatusIncidentCard
        v-for="incident in props.active"
        :key="incident.id"
        :incident="incident"
        :service-name="serviceName(incident.serviceId)" />
      <StatusIncidentCard
        v-for="incident in visiblePast"
        :key="incident.id"
        :incident="incident"
        :service-name="serviceName(incident.serviceId)" />
    </div>

    <p v-else class="incidents__empty">
      <AppIcon name="ph:seal-check" size="1.125rem" />
      {{ $t('status.incidents.none') }}
    </p>

    <button
      v-if="props.past.length > VISIBLE_PAST"
      type="button"
      class="incidents__more"
      @click="showAll = !showAll">
      {{
        showAll
          ? $t('status.incidents.showLess')
          : $t('status.incidents.showAll', { count: props.past.length })
      }}
      <AppIcon
        name="ph:caret-down"
        class="incidents__more-caret"
        :class="{ 'incidents__more-caret--open': showAll }" />
    </button>
  </section>
</template>

<style scoped lang="scss">
.incidents {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);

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

  &__panel {
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  &__skeleton-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);

    & + & {
      border-top: 1px solid var(--color-border);
    }
  }

  &__skeleton-top {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  &__empty {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-5) var(--space-6);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-lg);

    :deep(svg) {
      color: var(--color-success);
    }
  }

  &__more {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    align-self: center;
    padding: var(--space-2) var(--space-3);
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: var(--radius-md);
    transition:
      color var(--transition-fast),
      background var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }
  }

  &__more-caret {
    transition: transform var(--transition-base);

    &--open {
      transform: rotate(180deg);
    }
  }
}
</style>
