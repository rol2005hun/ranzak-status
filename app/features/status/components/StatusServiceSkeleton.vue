<template>
  <article class="skeleton-row" aria-hidden="true">
    <div class="skeleton-row__head">
      <div class="skeleton-row__left">
        <span class="skeleton-row__icon skeleton-shimmer" />
        <span class="skeleton-row__title skeleton-shimmer" />
      </div>
      <span class="skeleton-row__pill skeleton-shimmer" />
    </div>
    <span class="skeleton-row__bars skeleton-shimmer" />
    <span class="skeleton-row__meta skeleton-shimmer" />
  </article>
</template>

<style scoped lang="scss">
.skeleton-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-top: 3px solid var(--color-border);
  border-radius: var(--radius-lg);

  &__head {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  &__left {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  &__icon {
    width: 2.125rem;
    height: 2.125rem;
    border-radius: var(--radius-md);
  }

  &__title {
    width: 11rem;
    height: 1rem;
    border-radius: var(--radius-sm);
  }

  &__pill {
    width: 5.5rem;
    height: 1.5rem;
    border-radius: var(--radius-full);
  }

  &__bars {
    height: 1.5rem;
    border-radius: var(--radius-sm);
  }

  &__meta {
    width: 65%;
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
