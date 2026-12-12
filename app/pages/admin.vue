<script setup lang="ts">
definePageMeta({ layout: 'status' });

const { t } = useI18n();
const { ready, services, activeIncidents, pastIncidents, refresh } = useStatus();
const { isUnlocked } = useStatusAdmin();

await ready;

const allIncidents = computed(() => [...activeIncidents.value, ...pastIncidents.value]);

useHead({ title: t('status.admin.title'), meta: [{ name: 'robots', content: 'noindex' }] });
</script>

<template>
  <div class="admin-page">
    <header class="page-head" :class="{ 'page-head--centered': !isUnlocked }">
      <h1 class="page-head__title">{{ $t('status.admin.title') }}</h1>
      <p class="page-head__subtitle">{{ $t('status.admin.subtitle') }}</p>
    </header>

    <StatusAdminPanel :services="services" :incidents="allIncidents" @changed="refresh" />
  </div>
</template>

<style scoped lang="scss">
.admin-page {
  max-width: 48rem;
  margin-inline: auto;
}

.page-head {
  padding-block: var(--space-8);

  &--centered {
    text-align: center;
  }

  &__title {
    font-family: var(--font-display);
    font-size: var(--text-4xl);
    font-weight: var(--font-weight-bold);
    letter-spacing: -0.03em;
  }

  &__subtitle {
    margin-top: var(--space-2);
    color: var(--color-text-secondary);
  }
}
</style>
