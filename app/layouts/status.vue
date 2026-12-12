<script setup lang="ts">
const route = useRoute();
</script>

<template>
  <div class="shell">
    <header class="shell__header">
      <nav class="shell__nav">
        <NuxtLink to="/" class="shell__brand">
          <img src="/logo.png" alt="" class="shell__logo" />
          <span>{{ $t('status.brand') }}</span>
        </NuxtLink>
        <div class="shell__actions">
          <div class="shell__links">
            <NuxtLink
              to="/"
              class="shell__link"
              :class="{ 'shell__link--active': route.path === '/' }">
              {{ $t('status.nav.status') }}
            </NuxtLink>
            <NuxtLink
              to="/admin"
              class="shell__link"
              :class="{ 'shell__link--active': route.path === '/admin' }">
              {{ $t('status.nav.admin') }}
            </NuxtLink>
          </div>
          <span class="shell__divider" aria-hidden="true" />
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
    gap: var(--space-2);
    align-items: center;
  }

  &__links {
    display: flex;
    gap: var(--space-1);
    align-items: center;
  }

  &__link {
    padding: 0.375rem var(--space-3);
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    text-decoration: none;
    border-radius: var(--radius-md);
    transition:
      color var(--transition-fast),
      background var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
    }

    &--active {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }
  }

  &__divider {
    width: 1px;
    height: 1.25rem;
    margin-inline: var(--space-1);
    background: var(--color-border);
  }

  &__main {
    flex: 1;
    padding-block: var(--space-12) var(--space-16);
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

  .shell__brand span,
  .shell__divider {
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
