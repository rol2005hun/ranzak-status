<template>
  <article class="skeleton-row" aria-hidden="true">
    <div class="skeleton-row__head">
      <span class="skeleton-row__icon skeleton-shimmer" />
      <div class="skeleton-row__identity">
        <span class="skeleton-row__title skeleton-shimmer" />
        <span class="skeleton-row__subtitle skeleton-shimmer" />
      </div>
      <span class="skeleton-row__state skeleton-shimmer" />
    </div>
    <span class="skeleton-row__bars skeleton-shimmer" />
    <span class="skeleton-row__meta skeleton-shimmer" />
  </article>
</template>

<style scoped lang="scss">
.skeleton-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-6);

  & + & {
    border-top: 1px solid var(--color-border);
  }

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
    width: 2.25rem;
    height: 2.25rem;
    border-radius: var(--radius-md);
  }

  &__title {
    width: 7rem;
    height: 0.875rem;
    border-radius: var(--radius-sm);
  }

  &__subtitle {
    width: 9rem;
    height: 0.625rem;
    border-radius: var(--radius-sm);
  }

  &__state {
    width: 5rem;
    height: 0.875rem;
    border-radius: var(--radius-full);
  }

  &__bars {
    height: 2rem;
    border-radius: var(--radius-sm);
  }

  &__meta {
    width: 55%;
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
