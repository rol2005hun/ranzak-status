<script setup lang="ts">
import type { ServiceStatus, StatusSummaryStats } from '../types/status.types';

interface Props {
  overall: ServiceStatus;
  generatedAt: string | null;
  stats: StatusSummaryStats | null;
  intervalSeconds: number;
}

const props = defineProps<Props>();
const { formatRelative, formatTime, formatPercent } = useStatusFormat();

const ICONS: Record<ServiceStatus, string> = {
  operational: 'ph:check-bold',
  degraded: 'ph:warning-bold',
  outage: 'ph:lightning-slash-bold',
  unknown: 'ph:circle-notch-bold'
};
</script>

<template>
  <section class="hero" :class="`hero--${props.overall}`" aria-live="polite">
    <div class="hero__top">
      <div class="hero__main">
        <span
          class="hero__badge"
          :class="{ 'hero__badge--spinning': props.overall === 'unknown' }"
          aria-hidden="true">
          <AppIcon :key="props.overall" :name="ICONS[props.overall]" size="1.5rem" />
        </span>
        <div class="hero__copy">
          <h1 class="hero__title">{{ $t(`status.overall.${props.overall}`) }}</h1>
          <p class="hero__hint">{{ $t(`status.overallHint.${props.overall}`) }}</p>
        </div>
      </div>

      <p v-if="props.generatedAt" class="hero__meta">
        {{ $t('status.footer.generated', { time: formatRelative(props.generatedAt) }) }} ·
        {{ formatTime(props.generatedAt) }}
      </p>
    </div>

    <dl class="hero__stats">
      <div class="hero__stat">
        <dt>{{ $t('status.stats.uptime') }}</dt>
        <dd>{{ formatPercent(props.stats?.uptime ?? null) }}</dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.response') }}</dt>
        <dd>
          {{
            props.stats?.avgLatencyMs === null || props.stats?.avgLatencyMs === undefined
              ? $t('status.service.noLatency')
              : $t('status.service.latency', { value: props.stats.avgLatencyMs })
          }}
        </dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.incidents') }}</dt>
        <dd>{{ props.stats?.incidentCount ?? 0 }}</dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.nextCheck') }}</dt>
        <dd>{{ $t('status.stats.every', { seconds: props.intervalSeconds }) }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped lang="scss">
.hero {
  --tone: var(--color-text-secondary);

  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  background: color-mix(in srgb, var(--tone) 7%, var(--color-surface));
  border: 1px solid color-mix(in srgb, var(--tone) 32%, var(--color-border));
  border-left: 4px solid var(--tone);
  border-radius: var(--radius-lg);

  &--operational {
    --tone: var(--color-success);
  }

  &--degraded {
    --tone: var(--color-warning);
  }

  &--outage {
    --tone: var(--color-danger);
  }

  &__top {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  &__main {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    min-width: 0;
  }

  &__badge {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 15%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 35%, transparent);
    border-radius: var(--radius-lg);

    &--spinning :deep(svg) {
      animation: spin 1.4s linear infinite;
    }
  }

  &__title {
    font-family: var(--font-display);
    font-size: clamp(var(--text-xl), 2.5vw, var(--text-2xl));
    font-weight: var(--font-weight-bold);
    line-height: var(--leading-tight);
    letter-spacing: -0.02em;
  }

  &__hint {
    margin-top: 2px;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  &__meta {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: var(--space-4);
    padding-top: var(--space-3);
    border-top: 1px solid color-mix(in srgb, var(--tone) 18%, var(--color-border));
  }

  &__stat {
    dt {
      font-size: 0.6875rem;
      color: var(--color-text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    dd {
      margin-top: 2px;
      font-family: var(--font-mono);
      font-size: var(--text-base);
      font-weight: var(--font-weight-semibold);
      white-space: nowrap;
    }
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .hero {
    padding: var(--space-4);
  }

  .hero__stats {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__badge--spinning :deep(svg) {
    animation: none;
  }
}
</style>
