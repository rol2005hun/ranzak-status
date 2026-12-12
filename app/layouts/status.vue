<script setup lang="ts">
const route = useRoute();
</script>

<template>
  <div class="shell">
    <header class="shell__header">
      <nav class="shell__nav">
        <NuxtLink to="/" class="shell__brand">
          <span class="shell__mark"><AppIcon name="ph:pulse-bold" size="1.1rem" /></span>
          <span>{{ $t('status.brand') }}</span>
        </NuxtLink>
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
          <StatusThemePicker />
          <AppLanguagePicker />
        </div>
      </nav>
    </header>

    <main class="shell__main">
      <slot />
    </main>

    <footer class="shell__footer">
      <span class="shell__pulse" />
      <span>{{ $t('status.footer.refreshing') }}</span>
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
    position: relative;
    z-index: var(--z-sticky);
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
  }

  &__nav,
  &__main,
  &__footer {
    width: 100%;
    max-width: 72rem;
    padding-inline: var(--space-5);
    margin-inline: auto;
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding-block: var(--space-3);
  }

  &__brand {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-family: var(--font-display);
    font-size: var(--text-base);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    text-decoration: none;
    letter-spacing: -0.02em;
  }

  &__mark {
    display: grid;
    place-items: center;
    width: 1.85rem;
    height: 1.85rem;
    color: var(--color-primary);
    background: color-mix(in srgb, var(--color-primary) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-primary) 30%, transparent);
    border-radius: var(--radius-md);
  }

  &__links {
    display: flex;
    gap: var(--space-1);
    align-items: center;
  }

  &__link {
    padding: var(--space-2) var(--space-3);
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
      background: var(--color-surface-hover);
    }

    &--active {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }
  }

  &__main {
    flex: 1;
    padding-block: var(--space-6);
  }

  &__footer {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: center;
    padding-block: var(--space-5);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-disabled);
    border-top: 1px solid var(--color-border);
  }

  &__pulse {
    width: 0.4rem;
    height: 0.4rem;
    background: var(--color-success);
    border-radius: var(--radius-full);
  }
}
</style>
