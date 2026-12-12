<script setup lang="ts">
import type { DayBar } from '../types/status.types';

interface Props {
  days: DayBar[];
}

const props = defineProps<Props>();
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
      <span>{{ $t('status.service.today') }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.uptime {
  &__bars {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 1px;
    height: 1.5rem;
    padding: 0;
    list-style: none;
  }

  &__bar {
    border-radius: 2px;
    background: var(--color-border);
    cursor: default;
    transition:
      transform var(--transition-fast),
      filter var(--transition-fast);

    &--operational {
      background: var(--color-success);
    }

    &--degraded {
      background: var(--color-warning);
    }

    &--outage {
      background: var(--color-danger);
    }

    &:hover {
      filter: brightness(1.25);
      transform: scaleY(1.15);
    }
  }

  &__legend {
    display: flex;
    justify-content: space-between;
    margin-top: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-disabled);
  }
}
</style>
