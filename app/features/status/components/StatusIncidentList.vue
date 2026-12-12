<script setup lang="ts">
import type { Incident, ServiceSummary } from '../types/status.types';

interface Props {
  active: Incident[];
  past: Incident[];
  services: ServiceSummary[];
}

const VISIBLE_PAST = 4;

const props = defineProps<Props>();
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
      <span class="incidents__count">{{ props.active.length + props.past.length }}</span>
    </header>

    <div class="incidents__list">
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

    <p v-if="props.active.length + props.past.length === 0" class="incidents__empty">
      <AppIcon name="ph:seal-check" />
      {{ $t('status.incidents.none') }}
    </p>

    <AppButton v-if="props.past.length > VISIBLE_PAST" variant="ghost" @click="showAll = !showAll">
      {{
        showAll
          ? $t('status.incidents.showLess')
          : $t('status.incidents.showAll', { count: props.past.length })
      }}
    </AppButton>
  </section>
</template>

<style scoped lang="scss">
.incidents {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__head {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  &__heading {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: var(--font-weight-bold);
    letter-spacing: -0.02em;
  }

  &__count {
    padding: 0 var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  &__empty {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-4) var(--space-5);
    color: var(--color-text-secondary);
    background: var(--color-surface);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-lg);
  }
}
</style>
