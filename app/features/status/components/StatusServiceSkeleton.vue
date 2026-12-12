<template>
  <article class="skeleton-row" aria-hidden="true">
    <div class="skeleton-row__head">
      <span class="skeleton-row__icon skeleton-shimmer" />
      <div class="skeleton-row__identity">
        <span class="skeleton-row__title skeleton-shimmer" />
        <span class="skeleton-row__subtitle skeleton-shimmer" />
      </div>
    </div>
    <span class="skeleton-row__bars skeleton-shimmer" />
    <span class="skeleton-row__chart skeleton-shimmer" />
    <span class="skeleton-row__meta skeleton-shimmer" />
  </article>
</template>

<style scoped lang="scss">
.skeleton-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);

  &__head {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  &__identity {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-2);
  }

  &__icon {
    width: 2.125rem;
    height: 2.125rem;
    border-radius: var(--radius-md);
  }

  &__title {
    width: 65%;
    height: 0.875rem;
    border-radius: var(--radius-sm);
  }

  &__subtitle {
    width: 50%;
    height: 0.625rem;
    border-radius: var(--radius-sm);
  }

  &__bars {
    height: 1.5rem;
    border-radius: var(--radius-sm);
  }

  &__chart {
    height: 2.25rem;
    border-radius: var(--radius-sm);
  }

  &__meta {
    width: 60%;
    height: 0.75rem;
    border-radius: var(--radius-sm);
  }
}

.skeleton-shimmer {
  background: linear-gradient(
    90deg,
    var(--color-surface-hover) 25%,
    var(--color-border) 50%,
    var(--color-surface-hover) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.6s ease-in-out infinite;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }

  100% {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-shimmer {
    animation: none;
  }
}
</style>
