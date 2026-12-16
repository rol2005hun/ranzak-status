<script setup lang="ts">
import type { SlaExportFormat } from '../types/status.types';

interface Props {
  compact?: boolean;
}

const props = withDefaults(defineProps<Props>(), { compact: false });
const { locale } = useI18n();

const now = useState<number>('status-now', () => Date.now());

const monthOptions = computed(() => {
  const base = new Date(now.value);
  const formatter = new Intl.DateTimeFormat(locale.value, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC'
  });

  return [0, 1, 2].map((offset) => {
    const date = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - offset, 1));
    const value = date.toISOString().slice(0, 7);
    return {
      value,
      label: formatter.format(date)
    };
  });
});

const selectedMonth = ref<string>(monthOptions.value[0]?.value ?? '');

function exportUrl(format: SlaExportFormat): string {
  const params = new URLSearchParams({
    month: selectedMonth.value,
    format,
    download: '1'
  });
  return `/api/sla?${params.toString()}`;
}
</script>

<template>
  <section class="sla-export" :class="{ 'sla-export--compact': props.compact }">
    <div class="sla-export__copy">
      <h2 class="sla-export__title">{{ $t('status.sla.title') }}</h2>
      <p v-if="!props.compact" class="sla-export__subtitle">{{ $t('status.sla.subtitle') }}</p>
    </div>

    <div class="sla-export__controls">
      <div class="sla-export__month">
        <AppSelect
          id="sla-month"
          :model-value="selectedMonth"
          :options="monthOptions"
          :aria-label="$t('status.sla.monthLabel')"
          @update:model-value="selectedMonth = String($event)" />
      </div>

      <a
        :href="exportUrl('json')"
        :download="`sla-report-${selectedMonth}.json`"
        class="sla-export__btn">
        <AppIcon name="ph:download-simple" size="0.875rem" />
        <span>{{ $t('status.sla.exportJson') }}</span>
      </a>

      <a
        :href="exportUrl('csv')"
        :download="`sla-report-${selectedMonth}.csv`"
        class="sla-export__btn sla-export__btn--primary">
        <AppIcon name="ph:download-simple" size="0.875rem" />
        <span>{{ $t('status.sla.exportCsv') }}</span>
      </a>
    </div>
  </section>
</template>

<style scoped lang="scss">
.sla-export {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);

  &--compact {
    padding: var(--space-3) var(--space-4);
  }

  &__copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__title {
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__subtitle {
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  &__month {
    --select-padding-y: 0.35rem;
    --select-padding-x: var(--space-3);
    --select-font-size: var(--text-xs);
    --select-radius: var(--radius-md);

    min-width: 10.5rem;
  }

  &__btn {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    height: 2rem;
    padding: 0 var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    text-decoration: none;
    white-space: nowrap;
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition:
      border-color var(--transition-fast),
      background var(--transition-fast);

    &:hover {
      background: var(--color-surface);
      border-color: var(--color-text-secondary);
    }

    &--primary {
      color: var(--color-primary-foreground);
      background: var(--color-primary);
      border-color: var(--color-primary);

      &:hover {
        background: var(--color-primary-hover);
        border-color: var(--color-primary-hover);
      }
    }
  }
}

@media (max-width: 639px) {
  .sla-export__controls,
  .sla-export__month {
    width: 100%;
  }
}
</style>
