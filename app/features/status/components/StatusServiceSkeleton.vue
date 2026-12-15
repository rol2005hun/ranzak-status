<template>
  <article class="skeleton-row" aria-hidden="true">
    <div class="skeleton-row__head">
      <AppSkeleton width="2.125rem" height="2.125rem" radius="md" class="skeleton-row__icon" />
      <div class="skeleton-row__identity">
        <div class="skeleton-row__top-line">
          <AppSkeleton variant="text" width="46%" height="1rem" />
          <AppSkeleton variant="pill" width="4.75rem" height="1rem" />
        </div>
        <AppSkeleton variant="text" width="52%" height="0.875rem" />
      </div>
    </div>

    <div class="skeleton-row__uptime">
      <AppSkeleton width="100%" height="1.5rem" radius="sm" />
      <div class="skeleton-row__legend">
        <AppSkeleton variant="text" width="3.75rem" height="0.75rem" />
        <AppSkeleton variant="text" width="2.75rem" height="0.75rem" />
        <AppSkeleton variant="text" width="2.25rem" height="0.75rem" />
      </div>
    </div>

    <div class="skeleton-row__chart">
      <AppSkeleton variant="text" width="6.5rem" height="0.8rem" />
      <AppSkeleton width="100%" height="2.25rem" radius="sm" />
    </div>

    <div class="skeleton-row__metrics">
      <div v-for="n in 6" :key="n" class="skeleton-row__metric">
        <AppSkeleton variant="text" width="58%" height="0.8rem" />
        <AppSkeleton variant="text" width="68%" height="0.95rem" />
      </div>
    </div>

    <div class="skeleton-row__foot">
      <AppSkeleton variant="text" width="62%" height="0.8rem" />
      <AppSkeleton variant="text" width="48%" height="0.8rem" />
    </div>
  </article>
</template>

<style scoped lang="scss">
.skeleton-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  height: 100%;
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);

  &__head {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  &__icon {
    flex-shrink: 0;
  }

  &__identity {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  &__top-line {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }

  &__uptime {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  &__legend {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__chart {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-3);
  }

  &__metric {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  &__foot {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: var(--space-3);
    margin-top: auto;
    border-top: 1px dashed var(--color-border);
  }
}
</style>
