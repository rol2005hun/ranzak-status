<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '../types/status.types';

const emit = defineEmits<{ refresh: [] }>();

const { t } = useI18n();
const router = useRouter();
const store = useStatusStore();
const { themes, setTheme } = useTheme();

const isOpen = ref(false);
const query = ref('');
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);

const allItems = computed<CommandPaletteItem[]>(() => {
  const serviceItems: CommandPaletteItem[] = store.services.map((service) => ({
    id: `service:${service.id}`,
    group: 'services',
    label: service.name,
    hint: service.description,
    icon:
      service.icon.startsWith('/') ||
      service.icon.startsWith('https://') ||
      service.icon.startsWith('http://')
        ? 'ph:cube'
        : service.icon,
    keywords: `${service.name} ${service.description} ${service.group}`,
    action: async () => {
      await router.push(`/service/${service.id}`);
    }
  }));

  const currentMonth = new Date().toISOString().slice(0, 7);

  const actionItems: CommandPaletteItem[] = [
    {
      id: 'action:home',
      group: 'actions',
      label: t('status.palette.actions.home'),
      icon: 'ph:heartbeat',
      action: async () => {
        await router.push('/');
      }
    },
    {
      id: 'action:admin',
      group: 'actions',
      label: t('status.palette.actions.admin'),
      icon: 'ph:wrench',
      action: async () => {
        await router.push('/admin');
      }
    },
    {
      id: 'action:refresh',
      group: 'actions',
      label: t('status.palette.actions.refresh'),
      icon: 'ph:arrows-clockwise',
      action: () => {
        emit('refresh');
      }
    },
    {
      id: 'action:rss',
      group: 'actions',
      label: t('status.palette.actions.rss'),
      icon: 'ph:rss',
      action: () => {
        window.open('/api/feed.xml', '_blank', 'noopener,noreferrer');
      }
    },
    {
      id: 'action:sla',
      group: 'actions',
      label: t('status.palette.actions.slaCsv'),
      icon: 'ph:download-simple',
      action: () => {
        window.location.href = `/api/sla?month=${currentMonth}&format=csv&download=1`;
      }
    }
  ];

  const themeItems: CommandPaletteItem[] = themes.map((theme) => ({
    id: `theme:${theme.id}`,
    group: 'themes',
    label: t(`status.themes.${theme.id}`),
    icon: theme.icon,
    keywords: `theme ${theme.id}`,
    action: () => {
      setTheme(theme.id);
    }
  }));

  return [...serviceItems, ...actionItems, ...themeItems];
});

const filteredItems = computed<CommandPaletteItem[]>(() => {
  const needle = query.value.trim().toLowerCase();
  if (!needle) return allItems.value;
  return allItems.value.filter((item) => {
    const haystack = `${item.label} ${item.hint ?? ''} ${item.keywords ?? ''}`.toLowerCase();
    return haystack.includes(needle);
  });
});

const groupedItems = computed<Array<{ group: CommandPaletteGroup; items: CommandPaletteItem[] }>>(
  () => {
    const order: CommandPaletteGroup[] = ['services', 'actions', 'themes'];
    return order
      .map((group) => ({
        group,
        items: filteredItems.value.filter((item) => item.group === group)
      }))
      .filter((entry) => entry.items.length > 0);
  }
);

const flatOrdered = computed<CommandPaletteItem[]>(() =>
  groupedItems.value.flatMap((entry) => entry.items)
);

watch(query, () => {
  activeIndex.value = 0;
});

watch(isOpen, (open: boolean) => {
  if (!import.meta.client) return;
  document.body.style.overflow = open ? 'hidden' : '';
});

function openPalette(): void {
  isOpen.value = true;
  query.value = '';
  activeIndex.value = 0;
  nextTick(() => {
    inputRef.value?.focus();
  });
}

function closePalette(): void {
  isOpen.value = false;
}

async function runItem(item: CommandPaletteItem): Promise<void> {
  closePalette();
  await item.action();
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

function handleGlobalKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (isOpen.value) closePalette();
    else openPalette();
    return;
  }

  if (event.key === '/' && !isOpen.value && !isEditableElement(event.target)) {
    event.preventDefault();
    openPalette();
    return;
  }

  if (!isOpen.value) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    closePalette();
    return;
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (flatOrdered.value.length > 0) {
      activeIndex.value = (activeIndex.value + 1) % flatOrdered.value.length;
    }
    return;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (flatOrdered.value.length > 0) {
      activeIndex.value =
        (activeIndex.value - 1 + flatOrdered.value.length) % flatOrdered.value.length;
    }
    return;
  }

  if (event.key === 'Enter') {
    const selected = flatOrdered.value[activeIndex.value];
    if (selected) {
      event.preventDefault();
      void runItem(selected);
    }
  }
}

function indexOfItem(id: string): number {
  return flatOrdered.value.findIndex((item) => item.id === id);
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <button
    type="button"
    class="palette-trigger"
    :aria-label="$t('status.palette.trigger')"
    @click="openPalette">
    <AppIcon name="ph:magnifying-glass" size="0.875rem" />
    <span class="palette-trigger__label">{{ $t('status.palette.trigger') }}</span>
    <kbd class="palette-trigger__kbd">Ctrl K</kbd>
  </button>

  <Teleport to="body">
    <div v-if="isOpen" class="palette-backdrop" @click.self="closePalette">
      <div
        class="palette"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('status.palette.placeholder')">
        <div class="palette__search">
          <AppIcon name="ph:magnifying-glass" size="1rem" class="palette__search-icon" />
          <input
            ref="inputRef"
            v-model="query"
            type="search"
            class="palette__input"
            :placeholder="$t('status.palette.placeholder')" />
          <kbd class="palette__esc">ESC</kbd>
        </div>

        <div class="palette__body">
          <p v-if="groupedItems.length === 0" class="palette__empty">
            {{ $t('status.palette.empty') }}
          </p>

          <section v-for="section in groupedItems" :key="section.group" class="palette__group">
            <h3 class="palette__group-title">
              {{ $t(`status.palette.groups.${section.group}`) }}
            </h3>
            <button
              v-for="item in section.items"
              :key="item.id"
              type="button"
              class="palette__item"
              :class="{ 'palette__item--active': indexOfItem(item.id) === activeIndex }"
              @mouseenter="activeIndex = indexOfItem(item.id)"
              @click="runItem(item)">
              <AppIcon :name="item.icon" size="0.95rem" class="palette__item-icon" />
              <span class="palette__item-label">{{ item.label }}</span>
              <span v-if="item.hint" class="palette__item-hint">{{ item.hint }}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.palette-trigger {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  height: 2rem;
  padding: 0 var(--space-2) 0 var(--space-3);
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  cursor: pointer;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast);

  &:hover {
    color: var(--color-text-primary);
    border-color: var(--color-text-secondary);
  }

  &__kbd {
    padding: 1px 6px;
    font-family: var(--font-mono);
    font-size: 0.65rem;
    color: var(--color-text-secondary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }
}

.palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh var(--space-4) var(--space-4);
  overscroll-behavior: contain;
  background: var(--color-overlay);
  backdrop-filter: blur(4px);
}

.palette {
  width: 100%;
  max-width: 34rem;
  overflow: hidden;
  background: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);

  &__search {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  &__search-icon {
    flex-shrink: 0;
    color: var(--color-text-secondary);
  }

  &__input {
    flex: 1;
    min-width: 0;
    font-size: var(--text-sm);
    color: var(--color-text-primary);
    background: transparent;
    border: none;

    &::placeholder {
      color: var(--color-text-secondary);
    }

    &:focus {
      outline: none;
    }

    &::-webkit-search-cancel-button {
      display: none;
    }
  }

  &__esc {
    padding: 2px 6px;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }

  &__body {
    max-height: 22rem;
    padding: var(--space-2);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  &__empty {
    padding: var(--space-6);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    text-align: center;
  }

  &__group + &__group {
    margin-top: var(--space-2);
  }

  &__group-title {
    padding: var(--space-1) var(--space-3);
    font-size: var(--text-2xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  &__item {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    width: 100%;
    padding: var(--space-2) var(--space-3);
    font-size: var(--text-sm);
    color: var(--color-text-primary);
    text-align: left;
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: var(--radius-md);

    &--active {
      background: var(--color-surface-hover);
    }
  }

  &__item-icon {
    flex-shrink: 0;
    color: var(--color-text-secondary);
  }

  &__item-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__item-hint {
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }
}

@media (max-width: 640px) {
  .palette-trigger__label,
  .palette-trigger__kbd {
    display: none;
  }

  .palette-trigger {
    padding: 0 var(--space-2);
  }
}
</style>
