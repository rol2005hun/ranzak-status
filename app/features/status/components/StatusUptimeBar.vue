<script setup lang="ts">
import type { DayBar } from '../types/status.types';

interface Props {
  days: DayBar[];
  summary?: string;
}

const props = withDefaults(defineProps<Props>(), { summary: undefined });
const { t } = useI18n();
const { formatDate } = useStatusFormat();

function label(day: DayBar): string {
  const date = formatDate(day.date);
  if (day.uptime === null) return t('status.service.dayTooltipEmpty', { date });
  const uptime = day.uptime.toFixed(2);
  if (day.downMinutes > 0) {
    return t('status.service.dayTooltipDown', { date, uptime, minutes: day.downMinutes });
  }
  return t('status.service.dayTooltipUp', { date, uptime });
}
</script>

<template>
  <div class="uptime">
    <ul class="uptime__bars" role="list">
      <li
        v-for="day in props.days"
        :key="day.date"
        class="uptime__bar"
        :class="`uptime__bar--${day.status}`"
        :title="label(day)"
        :aria-label="label(day)" />
    </ul>
    <div class="uptime__legend">
      <span>{{ $t('status.service.history') }}</span>
      <span v-if="props.summary" class="uptime__summary">{{ props.summary }}</span>
      <span>{{ $t('status.service.today') }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.uptime {
  &__bars {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: 2px;
    height: 2rem;
    padding: 0;
    list-style: none;

    &:hover .uptime__bar {
      opacity: 0.55;
    }
  }

  &__bar {
    min-width: 0;
    cursor: default;
    background: color-mix(in srgb, var(--color-text-primary) 9%, transparent);
    border-radius: 2px;
    transition: opacity var(--transition-fast);

    &--operational {
      background: var(--color-success);
    }

    &--degraded {
      background: var(--color-warning);
    }

    &--outage {
      background: var(--color-danger);
    }

    .uptime__bars &:hover {
      opacity: 1;
    }
  }

  &__legend {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    margin-top: var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);

    &::before,
    &::after {
      order: 1;
      flex: 1;
      height: 1px;
      content: '';
      background: var(--color-border);
    }

    &::after {
      order: 3;
    }

    span:first-child {
      order: 0;
    }

    span:last-child {
      order: 4;
    }
  }

  &__summary {
    order: 2;
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;
  }
}

@media (max-width: 640px) {
  .uptime__bars {
    gap: 1px;
    height: 1.75rem;
  }
}
</style>
