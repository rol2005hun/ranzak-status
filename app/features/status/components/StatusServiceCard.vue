<script setup lang="ts">
import type { ServiceSummary } from '../types/status.types';

interface Props {
  service: ServiceSummary;
}

const props = defineProps<Props>();
const { t } = useI18n();
const { formatPercent, formatRelative } = useStatusFormat();

function ms(value: number | null): string {
  return value === null ? t('status.service.noLatency') : t('status.service.latency', { value });
}

const metrics = computed(() => [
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
        <AppIcon :name="props.service.icon" size="1.15rem" />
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
          <AppIcon name="ph:arrow-up-right" size="0.8rem" />
        </a>
      </div>
      <span class="service__pill">
        <span class="service__dot" />
        {{ $t(`status.state.${props.service.status}`) }}
      </span>
    </header>

    <p
      v-if="props.service.lastError && props.service.status !== 'operational'"
      class="service__error">
      <AppIcon name="ph:warning-circle" size="0.95rem" />
      <span>{{ props.service.lastError }}</span>
    </p>

    <div class="service__uptime-row">
      <span>
        <strong>{{ formatPercent(props.service.uptime7) }}</strong>
        {{ $t('status.metrics.days7') }}
      </span>
      <span class="service__sep">·</span>
      <span>
        <strong>{{ formatPercent(props.service.uptime30) }}</strong>
        {{ $t('status.metrics.days30') }}
      </span>
      <span class="service__sep">·</span>
      <span>
        <strong>{{ formatPercent(props.service.uptime) }}</strong>
        {{ $t('status.metrics.days90') }}
      </span>
    </div>

    <div class="service__chart">
      <StatusSparkline :series="props.service.latencySeries" />
      <span class="service__chart-label">{{ $t('status.metrics.lastHour') }}</span>
    </div>

    <dl class="service__metrics">
      <div v-for="metric in metrics" :key="metric.key" class="service__metric">
        <dt>{{ metric.label }}</dt>
        <dd>{{ metric.value }}</dd>
      </div>
    </dl>

    <StatusUptimeBar :days="props.service.days" />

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
            ? $t('status.service.lastIncident', { date: props.service.lastIncidentAt.slice(0, 10) })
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
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-top: 3px solid var(--tone);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast),
    transform var(--transition-base),
    box-shadow var(--transition-base);

  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow-lg);
    border-color: color-mix(in srgb, var(--tone) 55%, var(--color-border));
    border-top-color: var(--tone);
  }

  &--operational {
    --tone: var(--color-success);
  }

  &--degraded {
    --tone: var(--color-warning);
    background: color-mix(in srgb, var(--color-warning) 4%, var(--color-surface));
  }

  &--outage {
    --tone: var(--color-danger);
    background: color-mix(in srgb, var(--color-danger) 5%, var(--color-surface));
    border-color: color-mix(in srgb, var(--color-danger) 35%, var(--color-border));
    border-top-color: var(--color-danger);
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
    width: 2.125rem;
    height: 2.125rem;
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 14%, transparent);
    border-radius: var(--radius-md);
  }

  &__identity {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-family: var(--font-display);
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-tight);
    letter-spacing: -0.01em;
  }

  &__url {
    display: inline-flex;
    gap: 3px;
    align-items: center;
    max-width: 100%;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    text-decoration: none;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__pill {
    display: inline-flex;
    flex-shrink: 0;
    gap: var(--space-2);
    align-items: center;
    padding: 3px var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);
    border-radius: var(--radius-full);
  }

  &__dot {
    width: 0.45rem;
    height: 0.45rem;
    background: var(--tone);
    border-radius: var(--radius-full);
  }

  &--outage &__dot,
  &--degraded &__dot {
    animation: blink 1.4s ease-in-out infinite;
  }

  &__error {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: var(--space-1) var(--space-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 28%, transparent);
    border-radius: var(--radius-md);

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__uptime-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    align-items: center;
    padding: var(--space-2) var(--space-3);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    background: color-mix(in srgb, var(--color-text-primary) 4%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    strong {
      font-family: var(--font-mono);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
    }
  }

  &__sep {
    opacity: 0.4;
  }

  &__chart {
    display: flex;
    flex-direction: column;
    gap: 2px;

    :deep(.sparkline) {
      width: 100%;
      height: 2rem;
    }
  }

  &__chart-label {
    font-size: 0.6875rem;
    color: var(--color-text-disabled);
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-2);
  }

  &__metric {
    dt {
      font-size: 0.625rem;
      color: var(--color-text-disabled);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    dd {
      font-family: var(--font-mono);
      font-size: var(--text-xs);
      color: var(--color-text-primary);
      white-space: nowrap;
    }
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    justify-content: space-between;
    font-size: 0.6875rem;
    color: var(--color-text-disabled);
  }
}

@keyframes blink {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .service {
    transition: none;

    &__dot {
      animation: none;
    }
  }
}
</style>
