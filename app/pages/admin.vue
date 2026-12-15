<script setup lang="ts">
definePageMeta({ layout: 'status' });

const { t } = useI18n();
const { isLoading, services, activeIncidents, pastIncidents, maintenances, refresh } = useStatus();

const allIncidents = computed(() => [...activeIncidents.value, ...pastIncidents.value]);

useHead({ title: t('status.admin.title'), meta: [{ name: 'robots', content: 'noindex' }] });
</script>

<template>
  <div class="admin-page">
    <header class="page-head">
      <h1 class="page-head__title">{{ $t('status.admin.title') }}</h1>
      <p class="page-head__subtitle">{{ $t('status.admin.subtitle') }}</p>
    </header>

    <StatusAdminPanel
      :services="services"
      :incidents="allIncidents"
      :maintenances="maintenances"
      :loading="isLoading"
      @changed="refresh" />
  </div>
</template>

<style scoped lang="scss">
.admin-page {
  max-width: 44rem;
  margin-inline: auto;
}

.page-head {
  padding-bottom: var(--space-8);
  text-align: center;

  &__title {
    font-family: var(--font-display);
    font-size: clamp(1.75rem, 3.5vw, 2.25rem);
    font-weight: var(--font-weight-semibold);
    line-height: 1.15;
    letter-spacing: var(--tracking-tighter);
  }

  &__subtitle {
    margin-top: var(--space-2);
    color: var(--color-text-secondary);
  }
}
</style>
