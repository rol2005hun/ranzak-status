<script setup lang="ts">
import type { ThemeId } from '@/features/theme/types/theme.types';

const { themeId, themes, setTheme } = useTheme();

const isOpen = ref(false);
const root = ref<HTMLElement | null>(null);

const current = computed(() => themes.find((theme) => theme.id === themeId.value) ?? themes[0]);

function select(id: ThemeId): void {
  setTheme(id);
  isOpen.value = false;
}

onClickOutside(root, () => {
  isOpen.value = false;
});
</script>

<template>
  <div ref="root" class="picker" @keydown.esc="isOpen = false">
    <button
      class="picker__trigger"
      type="button"
      :aria-label="$t('status.nav.theme')"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen">
      <AppIcon :name="current?.icon ?? 'ph:palette'" />
      <AppIcon
        name="ph:caret-down"
        class="picker__caret"
        :class="{ 'picker__caret--open': isOpen }" />
    </button>

    <Transition name="picker-pop">
      <div v-if="isOpen" class="picker__popup" role="listbox" :aria-label="$t('status.nav.theme')">
        <button
          v-for="theme in themes"
          :key="theme.id"
          type="button"
          role="option"
          class="picker__option"
          :class="{ 'picker__option--active': theme.id === themeId }"
          :aria-selected="theme.id === themeId"
          @click="select(theme.id)">
          <span class="picker__swatch" :data-theme="theme.id" aria-hidden="true">
            <span class="picker__swatch-surface" />
            <span class="picker__swatch-accent" />
          </span>
          <span class="picker__label">{{ $t(`status.themes.${theme.id}`) }}</span>
          <AppIcon v-if="theme.id === themeId" name="ph:check-bold" class="picker__check" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
.picker {
  position: relative;

  &__trigger {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    height: 2rem;
    padding: 0 var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    transition:
      color var(--transition-fast),
      background var(--transition-fast);

    &:hover,
    &[aria-expanded='true'] {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }

    &:focus-visible {
      outline: 2px solid var(--color-ring);
      outline-offset: 2px;
    }
  }

  &__caret {
    font-size: 0.75rem;
    color: var(--color-text-secondary);
    transition: transform var(--transition-base);

    &--open {
      transform: rotate(180deg);
    }
  }

  &__popup {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    z-index: var(--z-dropdown);
    display: grid;
    grid-template-columns: repeat(2, minmax(8.5rem, 1fr));
    gap: var(--space-1);
    padding: var(--space-2);
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xl);
  }

  &__option {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: var(--space-2);
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    text-align: start;
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-md);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }

    &--active {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }
  }

  &__swatch {
    position: relative;
    flex-shrink: 0;
    width: 1.75rem;
    height: 1.75rem;
    overflow: hidden;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__swatch-surface {
    position: absolute;
    inset: 35% 12% 12%;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: 3px;
  }

  &__swatch-accent {
    position: absolute;
    top: 14%;
    left: 12%;
    width: 45%;
    height: 14%;
    background: var(--color-primary);
    border-radius: 2px;
  }

  &__label {
    flex: 1;
  }

  &__check {
    color: var(--color-primary);
  }
}

.picker-pop-enter-active,
.picker-pop-leave-active {
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}

.picker-pop-enter-from,
.picker-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>
