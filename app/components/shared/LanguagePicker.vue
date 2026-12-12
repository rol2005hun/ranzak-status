<script setup lang="ts">
const { locale, locales, setLocale } = useI18n();

const isOpen = ref(false);
const root = ref<HTMLElement | null>(null);

function togglePicker(): void {
  isOpen.value = !isOpen.value;
}

async function selectLocale(code: string): Promise<void> {
  await setLocale(code as never);
  isOpen.value = false;
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    isOpen.value = false;
  }
}

onClickOutside(root, () => {
  isOpen.value = false;
});
</script>

<template>
  <div ref="root" class="language-picker" @keydown="handleKeydown">
    <button
      id="language-picker-trigger"
      class="language-picker__trigger"
      type="button"
      :aria-label="$t('core.layout.changeLanguage')"
      aria-haspopup="listbox"
      :aria-expanded="isOpen ? 'true' : 'false'"
      @click="togglePicker">
      <AppIcon name="ph:translate" class="language-picker__trigger-icon" />
      <span class="language-picker__trigger-label">{{ locale.toUpperCase() }}</span>
      <AppIcon
        name="ph:caret-down"
        class="language-picker__caret"
        :class="{ 'language-picker__caret--open': isOpen }" />
    </button>

    <Transition name="language-picker-popup">
      <div
        v-if="isOpen"
        class="language-picker__popup"
        role="listbox"
        :aria-label="$t('core.layout.selectLanguage')">
        <div class="language-picker__options">
          <button
            v-for="item in locales"
            :id="`language-picker-option-${item.code}`"
            :key="item.code"
            type="button"
            class="language-picker__option"
            :class="{ 'language-picker__option--active': locale === item.code }"
            role="option"
            :aria-selected="locale === item.code ? 'true' : 'false'"
            @click="selectLocale(item.code)">
            <span class="language-picker__option-label">{{ item.name }}</span>
            <AppIcon
              v-if="locale === item.code"
              name="ph:check-bold"
              class="language-picker__option-check" />
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style lang="scss" scoped>
.language-picker {
  position: relative;
  display: inline-flex;

  &__trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    height: 2rem;
    padding: 0 var(--space-2);
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    background-color: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    transition:
      background-color var(--transition-fast),
      border-color var(--transition-fast),
      color var(--transition-fast),
      box-shadow var(--transition-fast),
      transform var(--transition-fast);

    &:hover,
    &[aria-expanded='true'] {
      background-color: var(--color-surface-hover);
      color: var(--color-text-primary);
    }

    &:focus-visible {
      outline: 2px solid var(--color-ring);
      outline-offset: 2px;
    }
  }

  &__trigger-icon,
  &__caret,
  &__option-check {
    flex-shrink: 0;
    font-size: 0.875rem;
  }

  &__trigger-label {
    min-width: 1.25rem;
    font-size: var(--text-xs);
    letter-spacing: 0.04em;
  }

  &__caret {
    transition: transform var(--transition-fast);

    &--open {
      transform: rotate(180deg);
    }
  }

  &__popup {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    min-width: 19rem;
    max-width: calc(100vw - var(--space-6));
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background-color: var(--color-surface-raised);
    box-shadow: var(--shadow-xl);
    z-index: var(--z-dropdown);
  }

  &__options {
    display: grid;
    grid-template-columns: repeat(2, minmax(8.5rem, 1fr));
    gap: var(--space-1);
    max-height: 20rem;
    overflow-y: auto;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-2) var(--space-3);
    border: none;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    text-align: left;
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast);

    &:hover {
      background-color: var(--color-surface-hover);
      color: var(--color-text-primary);
    }

    &--active {
      background-color: var(--color-surface-hover);
      color: var(--color-text-primary);
    }
  }

  &__option-label {
    flex: 1;
  }

  &__option-check {
    color: var(--color-primary);
  }
}

.language-picker-popup-enter-active,
.language-picker-popup-leave-active {
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}

.language-picker-popup-enter-from,
.language-picker-popup-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>
