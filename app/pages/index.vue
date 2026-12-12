<script setup lang="ts">
definePageMeta({ layout: 'status' });

const { t } = useI18n();
const {
  ready,
  services,
  overall,
  generatedAt,
  stats,
  checkIntervalSeconds,
  activeIncidents,
  pastIncidents
} = useStatus();

await ready;

useHead({ title: t('status.pageTitle') });
</script>

<template>
  <div class="page">
    <StatusHero
      :overall="overall"
      :generated-at="generatedAt"
      :stats="stats"
      :interval-seconds="checkIntervalSeconds" />

    <section class="page__section">
      <header class="page__head">
        <h2 class="page__heading">{{ $t('status.servicesTitle') }}</h2>
        <span v-if="services.length > 0" class="page__count">{{ services.length }}</span>
      </header>
      <div class="page__services">
        <template v-if="services.length > 0">
          <StatusServiceCard v-for="service in services" :key="service.id" :service="service" />
        </template>
        <template v-else>
          <StatusServiceSkeleton v-for="n in 4" :key="n" />
        </template>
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
    gap: var(--space-3);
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

  &__services {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-4);
  }
}

@media (max-width: 1179px) {
  .page__services {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .page {
    gap: var(--space-8);
  }

  .page__services {
    grid-template-columns: 1fr;
  }
}
</style>
