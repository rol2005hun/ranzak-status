<template>
  <div class="shell">
    <header class="shell__header">
      <nav class="shell__nav">
        <NuxtLink to="/" class="shell__brand">
          <img src="/logo.webp" alt="" class="shell__logo" />
          <span>{{ $t('status.brand') }}</span>
        </NuxtLink>
        <div class="shell__actions">
          <StatusThemePicker />
          <AppLanguagePicker />
        </div>
      </nav>
    </header>

    <main class="shell__main">
      <slot />
    </main>

    <footer class="shell__footer">
      <span class="shell__footer-brand">{{ $t('status.brand') }}</span>
      <span class="shell__footer-live">
        <span class="shell__pulse" aria-hidden="true" />
        {{ $t('status.footer.refreshing') }}
      </span>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  color: var(--color-text-primary);
  background: var(--color-bg);

  &__header {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background: color-mix(in srgb, var(--color-bg) 82%, transparent);
    border-bottom: 1px solid var(--color-border);
    backdrop-filter: blur(12px);
  }

  &__nav,
  &__main,
  &__footer {
    width: 100%;
    max-width: var(--content-width);
    padding-inline: var(--space-6);
    margin-inline: auto;
  }

  &__nav {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    justify-content: space-between;
    height: 3.5rem;
  }

  &__brand {
    display: inline-flex;
    gap: var(--space-3);
    align-items: center;
    min-width: 0;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    text-decoration: none;
    letter-spacing: -0.01em;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__logo {
    flex-shrink: 0;
    width: 1.75rem;
    height: 1.75rem;
    object-fit: contain;
    border-radius: var(--radius-full);
  }

  &__actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-1);
    align-items: center;
  }

  &__main {
    flex: 1;
    padding-block: var(--space-8) var(--space-12);
  }

  &__footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: center;
    justify-content: space-between;
    padding-block: var(--space-6);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    border-top: 1px solid var(--color-border);
  }

  &__footer-brand {
    font-weight: var(--font-weight-medium);
  }

  &__footer-live {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__pulse {
    position: relative;
    width: 0.375rem;
    height: 0.375rem;
    background: var(--color-success);
    border-radius: var(--radius-full);

    &::after {
      position: absolute;
      inset: 0;
      content: '';
      background: inherit;
      border-radius: inherit;
      animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
    }
  }
}

@keyframes ping {
  75%,
  100% {
    opacity: 0;
    transform: scale(2.6);
  }
}

@media (max-width: 640px) {
  .shell__nav,
  .shell__main,
  .shell__footer {
    padding-inline: var(--space-4);
  }

  .shell__brand span {
    display: none;
  }

  .shell__main {
    padding-block: var(--space-8) var(--space-12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .shell__pulse::after {
    animation: none;
  }
}
</style>
