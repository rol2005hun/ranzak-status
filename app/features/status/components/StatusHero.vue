<script setup lang="ts">
import type { ServiceStatus, StatusSummaryStats } from '../types/status.types';

interface Props {
  overall: ServiceStatus;
  generatedAt: string | null;
  stats: StatusSummaryStats | null;
  intervalSeconds: number;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), { loading: false });
const { t } = useI18n();
const { formatRelative, formatTime, formatPercent } = useStatusFormat();

const latency = computed<string>(() => {
  const value = props.stats?.avgLatencyMs;
  return value === null || value === undefined
    ? t('status.service.noLatency')
    : t('status.service.latency', { value });
});
</script>

<template>
  <section class="hero" :class="`hero--${props.overall}`" aria-live="polite">
    <div class="hero__top">
      <div class="hero__copy">
        <AppSkeleton :loading="props.loading" width="min(25rem, 80vw)" height="2.5rem" radius="md">
          <h1 class="hero__title">{{ $t(`status.overall.${props.overall}`) }}</h1>
        </AppSkeleton>
        <AppSkeleton
          :loading="props.loading"
          width="min(18rem, 75vw)"
          height="1.25rem"
          variant="text">
          <p class="hero__hint">{{ $t(`status.overallHint.${props.overall}`) }}</p>
        </AppSkeleton>
      </div>

      <div class="hero__aside">
        <AppSkeleton :loading="props.loading" variant="pill" width="5.5rem" height="1.75rem">
          <span class="hero__state">
            <span class="hero__dot" aria-hidden="true" />
            {{ $t(`status.state.${props.overall}`) }}
          </span>
        </AppSkeleton>
        <AppSkeleton v-if="props.loading" variant="text" width="15rem" height="1rem" />
        <p v-else-if="props.generatedAt" class="hero__meta">
          <span>
            {{ $t('status.footer.generated', { time: formatRelative(props.generatedAt) }) }}
          </span>
          <time :datetime="props.generatedAt">{{ formatTime(props.generatedAt) }}</time>
        </p>
      </div>
    </div>

    <dl class="hero__stats">
      <div class="hero__stat">
        <dt>{{ $t('status.stats.uptime') }}</dt>
        <dd>
          <AppSkeleton :loading="props.loading" variant="text" width="4.5rem" height="1.625rem">
            {{ formatPercent(props.stats?.uptime ?? null) }}
          </AppSkeleton>
        </dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.response') }}</dt>
        <dd>
          <AppSkeleton :loading="props.loading" variant="text" width="4.25rem" height="1.625rem">
            {{ latency }}
          </AppSkeleton>
        </dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.incidents') }}</dt>
        <dd>
          <AppSkeleton :loading="props.loading" variant="text" width="1.75rem" height="1.625rem">
            {{ props.stats?.incidentCount ?? 0 }}
          </AppSkeleton>
        </dd>
      </div>
      <div class="hero__stat">
        <dt>{{ $t('status.stats.nextCheck') }}</dt>
        <dd>
          <AppSkeleton :loading="props.loading" variant="text" width="5.5rem" height="1.625rem">
            {{ $t('status.stats.every', { seconds: props.intervalSeconds }) }}
          </AppSkeleton>
        </dd>
      </div>
    </dl>
  </section>
</template>

<style scoped lang="scss">
.hero {
  --tone: var(--color-text-disabled);

  display: flex;
  flex-direction: column;
  gap: var(--space-5);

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
    gap: var(--space-3) var(--space-6);
    align-items: flex-end;
    justify-content: space-between;
  }

  &__copy {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    align-items: flex-start;
  }

  &__aside {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    align-items: flex-end;
  }

  &__state {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    padding: 0.2rem var(--space-3) 0.2rem 0.625rem;
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
  }

  &__dot {
    position: relative;
    width: 0.45rem;
    height: 0.45rem;
    background: var(--tone);
    border-radius: var(--radius-full);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 22%, transparent);
  }

  &--outage &__dot,
  &--degraded &__dot {
    animation: breathe 2.4s ease-in-out infinite;
  }

  &--unknown &__dot {
    animation: breathe 1.2s ease-in-out infinite;
  }

  &__title {
    font-family: var(--font-display);
    font-size: clamp(1.625rem, 3vw, 2.25rem);
    font-weight: var(--font-weight-semibold);
    line-height: 1.12;
    letter-spacing: var(--tracking-tighter);
  }

  &__hint {
    max-width: 38rem;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  &__stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-3) var(--space-5);

    & + & {
      border-left: 1px solid var(--color-border);
    }

    dt {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
    }

    dd {
      font-size: var(--text-lg);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
      letter-spacing: var(--tracking-tight);
      white-space: nowrap;
    }
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);

    time {
      font-family: var(--font-mono);
    }

    span::after {
      margin-left: var(--space-2);
      content: '·';
    }
  }
}

@keyframes breathe {
  50% {
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--tone) 0%, transparent);
  }
}

@media (max-width: 720px) {
  .hero__aside {
    align-items: flex-start;
  }

  .hero__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero__stat:nth-child(3) {
    border-left: none;
  }

  .hero__stat:nth-child(n + 3) {
    border-top: 1px solid var(--color-border);
  }

  .hero__stat dd {
    font-size: var(--text-base);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__dot {
    animation: none !important;
  }
}
</style>
