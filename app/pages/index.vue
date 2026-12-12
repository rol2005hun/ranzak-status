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

    <section class="page__services">
      <template v-if="services.length > 0">
        <StatusServiceCard v-for="service in services" :key="service.id" :service="service" />
      </template>
      <template v-else>
        <StatusServiceSkeleton v-for="n in 3" :key="n" />
      </template>
    </section>

    <StatusIncidentList :active="activeIncidents" :past="pastIncidents" :services="services" />
  </div>
</template>

<style scoped lang="scss">
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__services {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
  }
}

@media (max-width: 900px) {
  .page__services {
    grid-template-columns: 1fr;
  }
}
</style>
