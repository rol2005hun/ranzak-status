<script setup lang="ts">
import type { ServiceSummary } from '../types/status.types';

interface Props {
  service: ServiceSummary;
}

const props = defineProps<Props>();
const { t } = useI18n();
const { formatPercent, formatRelative, formatUptime, formatDate } = useStatusFormat();

function ms(value: number | null): string {
  return value === null ? t('status.service.noLatency') : t('status.service.latency', { value });
}

const metrics = computed(() => [
  { key: 'days7', label: t('status.metrics.days7'), value: formatPercent(props.service.uptime7) },
  {
    key: 'days30',
    label: t('status.metrics.days30'),
    value: formatPercent(props.service.uptime30)
  },
  { key: 'response', label: t('status.metrics.response'), value: ms(props.service.latencyMs) },
  { key: 'average', label: t('status.metrics.average'), value: ms(props.service.avgLatencyMs) },
  { key: 'peak', label: t('status.metrics.peak'), value: ms(props.service.maxLatencyMs) },
  {
    key: 'http',
    label: t('status.metrics.http'),
    value:
      props.service.statusCode === null
        ? t('status.service.noLatency')
        : String(props.service.statusCode)
  }
]);
</script>

<template>
  <article class="service" :class="`service--${props.service.status}`">
    <header class="service__head">
      <span class="service__icon" aria-hidden="true">
        <img
          v-if="props.service.icon.startsWith('/')"
          :src="props.service.icon"
          :alt="props.service.name"
          class="service__logo" />
        <AppIcon v-else :name="props.service.icon" size="1.05rem" />
      </span>
      <div class="service__identity">
        <h3 class="service__name">{{ props.service.name }}</h3>
        <a
          class="service__url"
          :href="props.service.url"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="$t('status.service.visit', { name: props.service.name })">
          <span>{{ props.service.description }}</span>
          <AppIcon name="ph:arrow-up-right" size="0.75rem" />
        </a>
      </div>
      <span class="service__state">
        <span class="service__dot" aria-hidden="true" />
        {{ $t(`status.state.${props.service.status}`) }}
      </span>
    </header>

    <p
      v-if="props.service.lastError && props.service.status !== 'operational'"
      class="service__error">
      <AppIcon name="ph:warning-circle" size="0.875rem" />
      <span>{{ props.service.lastError }}</span>
    </p>

    <StatusUptimeBar :days="props.service.days" :summary="formatUptime(props.service.uptime)" />

    <div class="service__details">
      <div class="service__chart">
        <span class="service__label">{{ $t('status.metrics.lastHour') }}</span>
        <StatusSparkline :series="props.service.latencySeries" />
      </div>
      <dl class="service__metrics">
        <div v-for="metric in metrics" :key="metric.key" class="service__metric">
          <dt class="service__label">{{ metric.label }}</dt>
          <dd>{{ metric.value }}</dd>
        </div>
      </dl>
    </div>

    <footer v-if="props.service.lastCheckedAt" class="service__foot">
      <span>
        {{
          $t('status.service.lastChecked', {
            time: formatRelative(props.service.lastCheckedAt)
          })
        }}
      </span>
      <span>
        {{
          props.service.lastIncidentAt
            ? $t('status.service.lastIncident', { date: formatDate(props.service.lastIncidentAt) })
            : $t('status.service.noIncidents')
        }}
      </span>
    </footer>
  </article>
</template>

<style scoped lang="scss">
.service {
  --tone: var(--color-text-disabled);

  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  padding: var(--space-6);

  & + & {
    border-top: 1px solid var(--color-border);
  }

  &--operational {
    --tone: var(--color-success);
  }

  &--degraded {
    --tone: var(--color-warning);
  }

  &--outage {
    --tone: var(--color-danger);
  }

  &__head {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  &__icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    overflow: hidden;
    color: var(--color-text-primary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__logo {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__identity {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  &__name {
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-tight);
    letter-spacing: -0.01em;
  }

  &__url {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    align-self: flex-start;
    max-width: 100%;
    margin-top: 2px;
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    text-decoration: none;
    transition: color var(--transition-fast);

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__state {
    display: inline-flex;
    flex-shrink: 0;
    gap: var(--space-2);
    align-items: center;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--tone);
  }

  &--unknown &__state {
    color: var(--color-text-secondary);
  }

  &__dot {
    width: 0.5rem;
    height: 0.5rem;
    background: var(--tone);
    border-radius: var(--radius-full);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 20%, transparent);
  }

  &--outage &__dot,
  &--degraded &__dot {
    animation: blink 1.6s ease-in-out infinite;
  }

  &__error {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: var(--space-2) var(--space-3);
    margin-top: calc(var(--space-2) * -1);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 8%, transparent);
    border-radius: var(--radius-md);

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__details {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: var(--space-6);
    align-items: end;
  }

  &__chart {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);

    :deep(.sparkline) {
      width: 100%;
      height: 2.75rem;
    }
  }

  &__label {
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-3) var(--space-4);
  }

  &__metric dd {
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    justify-content: space-between;
    padding-top: var(--space-4);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    border-top: 1px dashed var(--color-border);
  }
}

@keyframes blink {
  50% {
    opacity: 0.4;
  }
}

@media (max-width: 720px) {
  .service {
    padding: var(--space-5) var(--space-4);
  }

  .service__details {
    grid-template-columns: 1fr;
    gap: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .service__dot {
    animation: none !important;
  }
}
</style>
