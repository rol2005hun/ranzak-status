<script setup lang="ts">
import type { Maintenance, ServiceSummary } from '../types/status.types';

interface Props {
  service: ServiceSummary;
  maintenance?: Maintenance | null;
}

const props = withDefaults(defineProps<Props>(), { maintenance: null });
const { t } = useI18n();
const { formatPercent, formatRelative, formatDate } = useStatusFormat();
const now = useState<number>('status-now', () => Date.now());

const maintenanceState = computed<'inProgress' | 'scheduled' | null>(() => {
  if (!props.maintenance) return null;
  return now.value >= new Date(props.maintenance.startedAt).getTime() ? 'inProgress' : 'scheduled';
});

function isImageIcon(icon: string): boolean {
  return icon.startsWith('https://') || icon.startsWith('http://');
}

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
      <span
        class="service__icon"
        :class="{ 'service__icon--image': isImageIcon(props.service.icon) }"
        aria-hidden="true">
        <img
          v-if="isImageIcon(props.service.icon)"
          :src="props.service.icon"
          :alt="props.service.name"
          class="service__logo" />
        <AppIcon
          v-else
          :name="props.service.icon.startsWith('/') ? 'ph:cube' : props.service.icon"
          size="1.05rem" />
      </span>
      <div class="service__identity">
        <div class="service__top-line">
          <h3 class="service__name">
            <NuxtLink :to="`/service/${props.service.id}`" class="service__name-link">
              {{ props.service.name }}
            </NuxtLink>
          </h3>
          <span class="service__state">
            <span class="service__dot" aria-hidden="true" />
            <span class="service__state-label">
              {{ $t(`status.state.${props.service.status}`) }}
            </span>
          </span>
        </div>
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
    </header>

    <p v-if="props.maintenance && maintenanceState" class="service__maintenance">
      <AppIcon
        :name="maintenanceState === 'inProgress' ? 'ph:wrench' : 'ph:calendar-blank'"
        size="0.875rem" />
      <span>
        {{ $t(`status.maintenance.state.${maintenanceState}`) }}: {{ props.maintenance.title }}
      </span>
    </p>

    <p
      v-if="props.service.lastError && props.service.status !== 'operational'"
      class="service__error">
      <AppIcon name="ph:warning-circle" size="0.875rem" />
      <span>{{ props.service.lastError }}</span>
    </p>

    <StatusUptimeBar :days="props.service.days" :summary="formatPercent(props.service.uptime)" />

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
  gap: var(--space-4);
  min-width: 0;
  height: 100%;
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition: border-color var(--transition-fast);

  &:hover {
    border-color: color-mix(in srgb, var(--tone) 38%, var(--color-border));
  }

  &--operational {
    --tone: var(--color-success);
  }

  &--degraded {
    --tone: var(--color-warning);
  }

  &--outage {
    --tone: var(--color-danger);
    border-color: color-mix(in srgb, var(--color-danger) 28%, var(--color-border));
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
    overflow: hidden;
    color: var(--color-text-primary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &--image {
      overflow: visible;
      background: transparent;
      border: none;
      border-radius: 0;
    }
  }

  &__logo {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: var(--radius-md);
  }

  &__identity {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &__top-line {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
    min-width: 0;
  }

  &__name {
    overflow: hidden;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-tight);
    text-overflow: ellipsis;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  &__name-link {
    text-decoration: none;
    transition: color var(--transition-fast);

    &:hover {
      color: var(--color-primary);
    }
  }

  &__url {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    align-self: flex-start;
    max-width: 100%;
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
    gap: 0.375rem;
    align-items: center;
    max-width: 55%;
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--tone);
  }

  &__state-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &--unknown &__state {
    color: var(--color-text-secondary);
  }

  &__dot {
    flex-shrink: 0;
    width: 0.45rem;
    height: 0.45rem;
    background: var(--tone);
    border-radius: var(--radius-full);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 20%, transparent);
  }

  &--outage &__dot,
  &--degraded &__dot {
    animation: blink 1.6s ease-in-out infinite;
  }

  &__maintenance {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: 0.375rem var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-primary);
    background: color-mix(in srgb, var(--color-primary) 10%, transparent);
    border-radius: var(--radius-md);

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__error {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: 0.375rem var(--space-2);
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

  &__chart {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);

    :deep(.sparkline) {
      width: 100%;
      height: 2.25rem;
    }
  }

  &__label {
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2) var(--space-3);
  }

  &__metric dd {
    font-size: var(--text-xs);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__foot {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-top: var(--space-3);
    margin-top: auto;
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
    border-top: 1px dashed var(--color-border);
  }
}

@keyframes blink {
  50% {
    opacity: 0.4;
  }
}

@media (prefers-reduced-motion: reduce) {
  .service__dot {
    animation: none !important;
  }
}
</style>
