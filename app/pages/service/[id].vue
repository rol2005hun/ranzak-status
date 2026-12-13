<script setup lang="ts">
import type { ServiceDetailPayload } from '@/features/status/types/status.types';

definePageMeta({ layout: 'status' });

const route = useRoute();
const { t } = useI18n();
const { formatDate, formatPercent, formatRelative } = useStatusFormat();

const serviceId = computed(() => String(route.params.id ?? ''));

const { data, error, refresh } = await useAsyncData<ServiceDetailPayload>(
  () => `service-detail-${serviceId.value}`,
  () => $fetch<ServiceDetailPayload>(`/api/service/${serviceId.value}`)
);

if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Service not found' });
}

if (import.meta.client) {
  useIntervalFn(() => {
    void refresh();
  }, 60_000);
}

const detail = computed(() => data.value);
const service = computed(() => detail.value?.service ?? null);

const activeIncidents = computed(
  () => detail.value?.incidents.filter((item) => item.resolvedAt === null) ?? []
);
const pastIncidents = computed(
  () => detail.value?.incidents.filter((item) => item.resolvedAt !== null) ?? []
);

const sslTone = computed<'ok' | 'warning' | 'danger' | 'unknown'>(() => {
  const ssl = detail.value?.ssl;
  if (!ssl) return 'unknown';
  if (!ssl.valid || ssl.daysRemaining <= 0) return 'danger';
  if (ssl.daysRemaining <= 14) return 'warning';
  return 'ok';
});

const badgeUrl = computed(() => `https://status.ranzak.dev/api/badge/${serviceId.value}.svg`);
const badgeMarkdown = computed(
  () => `![${service.value?.name ?? serviceId.value}](${badgeUrl.value})`
);
const copied = ref(false);

async function copyBadge(): Promise<void> {
  try {
    await navigator.clipboard.writeText(badgeMarkdown.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = false;
  }
}

function ms(value: number | null | undefined): string {
  return value === null || value === undefined
    ? t('status.service.noLatency')
    : t('status.service.latency', { value });
}

useHead({ title: computed(() => service.value?.name ?? t('status.pageTitle')) });
</script>

<template>
  <div v-if="service && detail" class="detail" :class="`detail--${service.status}`">
    <header class="detail__head">
      <NuxtLink to="/" class="detail__back">
        <AppIcon name="ph:arrow-left" size="0.95rem" />
        <span>{{ $t('status.detail.back') }}</span>
      </NuxtLink>

      <div class="detail__identity">
        <span
          class="detail__icon"
          :class="{ 'detail__icon--image': service.icon.startsWith('/') }"
          aria-hidden="true">
          <img
            v-if="service.icon.startsWith('/')"
            :src="service.icon"
            :alt="service.name"
            class="detail__logo" />
          <AppIcon v-else :name="service.icon" size="1.5rem" />
        </span>
        <div>
          <h1 class="detail__title">{{ service.name }}</h1>
          <a
            class="detail__url"
            :href="service.url"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="$t('status.service.visit', { name: service.name })">
            <span>{{ service.description }}</span>
            <AppIcon name="ph:arrow-up-right" size="0.85rem" />
          </a>
        </div>
      </div>

      <span class="detail__pill">
        <span class="detail__dot" aria-hidden="true" />
        {{ $t(`status.state.${service.status}`) }}
      </span>
    </header>

    <p v-if="service.lastError && service.status !== 'operational'" class="detail__error">
      <AppIcon name="ph:warning-circle" size="1rem" />
      <span>{{ service.lastError }}</span>
    </p>

    <dl class="detail__stats">
      <div class="detail__stat">
        <dt>{{ $t('status.metrics.response') }}</dt>
        <dd>{{ ms(service.latencyMs) }}</dd>
      </div>
      <div class="detail__stat">
        <dt>{{ $t('status.detail.min') }}</dt>
        <dd>{{ ms(detail.minLatencyMs) }}</dd>
      </div>
      <div class="detail__stat">
        <dt>{{ $t('status.metrics.average') }}</dt>
        <dd>{{ ms(service.avgLatencyMs) }}</dd>
      </div>
      <div class="detail__stat">
        <dt>{{ $t('status.metrics.peak') }}</dt>
        <dd>{{ ms(service.maxLatencyMs) }}</dd>
      </div>
    </dl>

    <section class="detail__card">
      <div class="detail__card-head">
        <h2 class="detail__section-title">{{ $t('status.metrics.lastHour') }}</h2>
        <span v-if="service.lastCheckedAt" class="detail__meta">
          {{ $t('status.service.lastChecked', { time: formatRelative(service.lastCheckedAt) }) }}
        </span>
      </div>
      <StatusServiceDetailChart :points="detail.latencyPoints" />
    </section>

    <section class="detail__card">
      <div class="detail__card-head">
        <h2 class="detail__section-title">{{ $t('status.service.history') }}</h2>
        <div class="detail__uptimes">
          <span>
            {{ $t('status.metrics.days7') }}:
            <strong>{{ formatPercent(service.uptime7) }}</strong>
          </span>
          <span>
            {{ $t('status.metrics.days30') }}:
            <strong>{{ formatPercent(service.uptime30) }}</strong>
          </span>
          <span>
            {{ $t('status.metrics.days90') }}:
            <strong>{{ formatPercent(service.uptime) }}</strong>
          </span>
        </div>
      </div>
      <StatusUptimeBar :days="service.days" :summary="formatPercent(service.uptime)" />
    </section>

    <div class="detail__two-col">
      <section class="detail__card">
        <h2 class="detail__section-title">
          <AppIcon name="ph:lock" size="1rem" />
          {{ $t('status.ssl.title') }}
        </h2>
        <dl v-if="detail.ssl" class="detail__kv">
          <div>
            <dt>{{ $t('status.ssl.status') }}</dt>
            <dd :class="`detail__ssl--${sslTone}`">
              {{ $t(`status.ssl.${sslTone}`) }}
            </dd>
          </div>
          <div>
            <dt>{{ $t('status.ssl.expires') }}</dt>
            <dd>
              {{ formatDate(detail.ssl.validTo) }} ({{
                $t('status.ssl.daysLeft', { days: detail.ssl.daysRemaining })
              }})
            </dd>
          </div>
          <div v-if="detail.ssl.issuer">
            <dt>{{ $t('status.ssl.issuer') }}</dt>
            <dd>{{ detail.ssl.issuer }}</dd>
          </div>
        </dl>
        <p v-else class="detail__muted">{{ $t('status.ssl.unavailable') }}</p>
      </section>

      <section class="detail__card">
        <h2 class="detail__section-title">{{ $t('status.detail.badgeTitle') }}</h2>
        <img
          :src="`/api/badge/${service.id}.svg`"
          :alt="`${service.name} status badge`"
          class="detail__badge-preview" />
        <div class="detail__copy-row">
          <code class="detail__code">{{ badgeMarkdown }}</code>
          <button type="button" class="detail__copy-btn" @click="copyBadge">
            <AppIcon :name="copied ? 'ph:check' : 'ph:copy'" size="0.875rem" />
            <span>{{ $t(copied ? 'status.detail.copied' : 'status.detail.copy') }}</span>
          </button>
        </div>
      </section>
    </div>

    <StatusMaintenanceList :maintenances="detail.maintenances" :services="[service]" />

    <StatusIncidentList :active="activeIncidents" :past="pastIncidents" :services="[service]" />
  </div>
</template>

<style scoped lang="scss">
.detail {
  --tone: var(--color-text-disabled);

  display: flex;
  flex-direction: column;
  gap: var(--space-6);

  &--operational {
    --tone: var(--color-success);
  }

  &--degraded {
    --tone: var(--color-warning);
  }

  &--outage {
    --tone: var(--color-danger);
  }

  &__back {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    justify-self: start;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    text-decoration: none;
    white-space: nowrap;
    transition: color var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__head {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: var(--space-4);
    align-items: center;
  }

  &__identity {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    justify-self: center;
  }

  &__icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 3rem;
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);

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
    border-radius: var(--radius-lg);
  }

  &__title {
    font-size: clamp(1.5rem, 3vw, 2rem);
    font-weight: var(--font-weight-semibold);
    line-height: 1.15;
    letter-spacing: var(--tracking-tighter);
  }

  &__url {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    text-decoration: none;

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__pill {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    justify-self: end;
    padding: var(--space-1) var(--space-3);
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--tone);
    white-space: nowrap;
    background: var(--color-surface);
    border: 1px solid color-mix(in srgb, var(--tone) 35%, var(--color-border));
    border-radius: var(--radius-full);
  }

  &__dot {
    width: 0.5rem;
    height: 0.5rem;
    background: var(--tone);
    border-radius: var(--radius-full);
  }

  &__error {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: var(--space-3) var(--space-4);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 10%, var(--color-surface));
    border: 1px solid color-mix(in srgb, var(--tone) 30%, var(--color-border));
    border-radius: var(--radius-lg);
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
    padding: var(--space-4) var(--space-5);

    & + & {
      border-left: 1px solid var(--color-border);
    }

    dt {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
    }

    dd {
      font-size: var(--text-xl);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
      letter-spacing: var(--tracking-tight);
    }
  }

  &__card {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  &__card-head {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: center;
    justify-content: space-between;
  }

  &__section-title {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__meta,
  &__muted {
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__uptimes {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);

    strong {
      color: var(--color-text-primary);
      font-variant-numeric: tabular-nums;
    }
  }

  &__two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  &__kv {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);

    dt {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
    }

    dd {
      font-size: var(--text-sm);
      font-weight: var(--font-weight-medium);
      font-variant-numeric: tabular-nums;
    }
  }

  &__ssl {
    &--ok {
      color: var(--color-success);
    }

    &--warning {
      color: var(--color-warning);
    }

    &--danger {
      color: var(--color-danger);
    }
  }

  &__badge-preview {
    align-self: flex-start;
    height: 20px;
  }

  &__copy-row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__code {
    flex: 1;
    min-width: 0;
    padding: var(--space-2) var(--space-3);
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    text-overflow: ellipsis;
    white-space: nowrap;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__copy-btn {
    display: inline-flex;
    flex-shrink: 0;
    gap: var(--space-1);
    align-items: center;
    padding: var(--space-2) var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    cursor: pointer;
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition: border-color var(--transition-fast);

    &:hover {
      border-color: var(--color-text-secondary);
    }
  }
}

@media (max-width: 900px) {
  .detail__two-col {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 639px) {
  .detail__head {
    grid-template-columns: 1fr auto;
  }

  .detail__identity {
    grid-column: 1 / -1;
    order: 2;
    justify-self: start;
  }

  .detail__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .detail__stat:nth-child(3) {
    border-left: none;
  }

  .detail__stat:nth-child(n + 3) {
    border-top: 1px solid var(--color-border);
  }
}
</style>
