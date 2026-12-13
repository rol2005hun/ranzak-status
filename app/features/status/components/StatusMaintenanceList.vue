<script setup lang="ts">
import type { Maintenance, ServiceSummary } from '../types/status.types';

interface Props {
  maintenances: Maintenance[];
  services: ServiceSummary[];
}

const props = defineProps<Props>();
const { locale } = useI18n();
const { formatDateTime } = useStatusFormat();
const { translated, requestTranslations } = useAutoTranslate();
const now = useState<number>('status-now', () => Date.now());

function collectTexts(): string[] {
  return props.maintenances.flatMap((item) => [item.title, item.message]);
}

onMounted(() => {
  void requestTranslations(collectTexts());
});

watch(
  [locale, () => props.maintenances],
  () => {
    void requestTranslations(collectTexts());
  },
  { deep: true }
);

function serviceName(id: string): string {
  return props.services.find((service) => service.id === id)?.name ?? id;
}

function stateOf(item: Maintenance): 'inProgress' | 'scheduled' {
  const start = new Date(item.startedAt).getTime();
  return now.value >= start ? 'inProgress' : 'scheduled';
}
</script>

<template>
  <section v-if="props.maintenances.length > 0" class="maintenance">
    <header class="maintenance__head">
      <h2 class="maintenance__heading">{{ $t('status.maintenance.title') }}</h2>
      <span class="maintenance__count">{{ props.maintenances.length }}</span>
    </header>

    <div class="maintenance__panel">
      <article
        v-for="item in props.maintenances"
        :key="item.id"
        class="maintenance__item"
        :class="`maintenance__item--${stateOf(item)}`">
        <span class="maintenance__icon" aria-hidden="true">
          <AppIcon
            :name="stateOf(item) === 'inProgress' ? 'ph:wrench' : 'ph:calendar-blank'"
            size="1rem" />
        </span>
        <div class="maintenance__body">
          <div class="maintenance__top">
            <h3 class="maintenance__title">{{ translated(item.title) }}</h3>
            <span class="maintenance__badge" :class="`maintenance__badge--${stateOf(item)}`">
              {{ $t(`status.maintenance.state.${stateOf(item)}`) }}
            </span>
          </div>
          <p class="maintenance__meta">
            <span class="maintenance__service">{{ serviceName(item.serviceId) }}</span>
            <span>{{ formatDateTime(item.startedAt) }} – {{ formatDateTime(item.endsAt) }}</span>
          </p>
          <p class="maintenance__message">{{ translated(item.message) }}</p>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.maintenance {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__head {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__heading {
    font-size: var(--text-lg);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__count {
    min-width: 1.375rem;
    padding: 0 var(--space-2);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    line-height: 1.375rem;
    color: var(--color-text-secondary);
    text-align: center;
    background: var(--color-surface-hover);
    border-radius: var(--radius-full);
  }

  &__panel {
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  &__item {
    display: flex;
    gap: var(--space-4);
    align-items: flex-start;
    padding: var(--space-4) var(--space-5);

    & + & {
      border-top: 1px solid var(--color-border);
    }
  }

  &__icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2rem;
    height: 2rem;
    color: var(--color-primary);
    background: color-mix(in srgb, var(--color-primary) 12%, transparent);
    border-radius: var(--radius-md);
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  &__top {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
  }

  &__badge {
    padding: 2px var(--space-2);
    font-size: var(--text-2xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-primary);
    border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
    border-radius: var(--radius-full);

    &--inProgress {
      background: color-mix(in srgb, var(--color-primary) 12%, transparent);
    }
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;

    > span + span::before {
      margin-right: var(--space-2);
      color: var(--color-text-secondary);
      content: '·';
    }
  }

  &__service {
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
  }

  &__message {
    margin-top: var(--space-1);
    font-size: var(--text-sm);
    line-height: var(--leading-relaxed);
    color: var(--color-text-secondary);
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
}
</style>
