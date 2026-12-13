<script setup lang="ts">
import type { Incident } from '../types/status.types';

interface Props {
  incident: Incident;
  serviceName: string;
}

const props = defineProps<Props>();
const { t, locale } = useI18n();
const { formatDateTime, formatDuration } = useStatusFormat();
const { translated, requestTranslations } = useAutoTranslate();

const isOngoing = computed(() => props.incident.resolvedAt === null);
const updates = computed(() => [...props.incident.updates].reverse());
const latest = computed(() => updates.value[0]);

function isAutoTitle(title: string): boolean {
  return props.incident.automatic && title.endsWith(' is unreachable');
}

function autoMessage(message: string): string | null {
  if (!props.incident.automatic) return null;
  if (message === 'The service is responding normally again.') {
    return t('status.incidents.autoResolved');
  }
  const match = message.match(
    /^Automatic monitoring detected (\d+) consecutive failed checks \((.+)\)\.$/
  );
  if (match && match[1] && match[2]) {
    return t('status.incidents.autoDetected', { count: match[1], reason: match[2] });
  }
  return null;
}

const displayTitle = computed(() => {
  if (isAutoTitle(props.incident.title)) {
    return t('status.incidents.autoTitle', { service: props.serviceName });
  }
  return translated(props.incident.title);
});

function formatMessage(message: string): string {
  return autoMessage(message) ?? translated(message);
}

function collectCustomTexts(): string[] {
  const texts: string[] = [];
  if (!isAutoTitle(props.incident.title)) texts.push(props.incident.title);
  for (const update of props.incident.updates) {
    if (autoMessage(update.message) === null) texts.push(update.message);
  }
  return texts;
}

onMounted(() => {
  void requestTranslations(collectCustomTexts());
});

watch(
  [locale, () => props.incident],
  () => {
    void requestTranslations(collectCustomTexts());
  },
  { deep: true }
);
</script>

<template>
  <details
    class="incident"
    :class="[`incident--${props.incident.severity}`, { 'incident--ongoing': isOngoing }]"
    :open="isOngoing">
    <summary class="incident__summary">
      <span class="incident__severity" aria-hidden="true">
        <AppIcon
          :name="props.incident.severity === 'outage' ? 'ph:lightning-slash' : 'ph:warning'"
          size="1rem" />
      </span>
      <span class="incident__main">
        <span class="incident__title">{{ displayTitle }}</span>
        <span class="incident__meta">
          <span class="incident__service">{{ props.serviceName }}</span>
          <span>{{ formatDateTime(props.incident.startedAt) }}</span>
          <span>{{ formatDuration(props.incident.startedAt, props.incident.resolvedAt) }}</span>
          <span class="incident__origin">
            {{
              $t(
                props.incident.automatic ? 'status.incidents.automatic' : 'status.incidents.manual'
              )
            }}
          </span>
        </span>
      </span>
      <span class="incident__state" :class="{ 'incident__state--ongoing': isOngoing }">
        <span class="incident__state-dot" aria-hidden="true" />
        {{ $t(isOngoing ? 'status.incidents.ongoing' : 'status.incidents.resolved') }}
      </span>
      <AppIcon name="ph:caret-down" class="incident__caret" />
    </summary>

    <div class="incident__body">
      <dl class="incident__facts">
        <div>
          <dt>{{ $t('status.incidents.started') }}</dt>
          <dd>{{ formatDateTime(props.incident.startedAt) }}</dd>
        </div>
        <div>
          <dt>{{ $t('status.incidents.endedAt') }}</dt>
          <dd>
            {{
              props.incident.resolvedAt
                ? formatDateTime(props.incident.resolvedAt)
                : $t('status.incidents.ongoing')
            }}
          </dd>
        </div>
        <div>
          <dt>{{ $t('status.incidents.duration') }}</dt>
          <dd>{{ formatDuration(props.incident.startedAt, props.incident.resolvedAt) }}</dd>
        </div>
        <div v-if="latest">
          <dt>{{ $t('status.incidents.latestPhase') }}</dt>
          <dd>{{ $t(`status.incidents.phase.${latest.phase}`) }}</dd>
        </div>
      </dl>

      <ol class="incident__timeline">
        <li
          v-for="(update, index) in updates"
          :key="update.id"
          class="incident__update"
          :class="{ 'incident__update--latest': index === 0 }">
          <span class="incident__node" aria-hidden="true" />
          <div class="incident__entry">
            <p class="incident__phase">
              <strong>{{ $t(`status.incidents.phase.${update.phase}`) }}</strong>
              <time :datetime="update.timestamp">{{ formatDateTime(update.timestamp) }}</time>
            </p>
            <p class="incident__message">{{ formatMessage(update.message) }}</p>
          </div>
        </li>
      </ol>
    </div>
  </details>
</template>

<style scoped lang="scss">
.incident {
  --tone: var(--color-warning);

  & + & {
    border-top: 1px solid var(--color-border);
  }

  &--outage {
    --tone: var(--color-danger);
  }

  &[open] &__caret {
    transform: rotate(180deg);
  }

  &__summary {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-4) var(--space-6);
    cursor: pointer;
    list-style: none;
    transition: background var(--transition-fast);

    &::-webkit-details-marker {
      display: none;
    }

    &:hover {
      background: color-mix(in srgb, var(--color-surface-hover) 60%, transparent);
    }

    &:focus-visible {
      outline-offset: -2px;
    }
  }

  &__severity {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2rem;
    height: 2rem;
    color: var(--color-text-secondary);
    background: var(--color-surface-hover);
    border-radius: var(--radius-md);
  }

  &--ongoing &__severity {
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 12%, transparent);
  }

  &__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &__title {
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-2);
    align-items: center;
    font-size: var(--text-xs);
    color: var(--color-text-secondary);

    > span + span::before {
      margin-right: var(--space-2);
      color: var(--color-text-disabled);
      content: '·';
    }
  }

  &__service {
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
  }

  &__origin {
    color: var(--color-text-secondary);
  }

  &__state {
    display: inline-flex;
    flex-shrink: 0;
    gap: 0.375rem;
    align-items: center;
    padding: 2px var(--space-2);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);

    &--ongoing {
      color: var(--tone);
      border-color: color-mix(in srgb, var(--tone) 35%, transparent);
    }
  }

  &__state-dot {
    width: 0.375rem;
    height: 0.375rem;
    background: var(--color-success);
    border-radius: var(--radius-full);
  }

  &__state--ongoing &__state-dot {
    background: var(--tone);
    animation: blink 1.6s ease-in-out infinite;
  }

  &__caret {
    flex-shrink: 0;
    color: var(--color-text-disabled);
    transition: transform var(--transition-base);
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    padding: var(--space-2) var(--space-6) var(--space-6)
      calc(var(--space-6) + 2rem + var(--space-4));
  }

  &__facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: var(--space-4);
    padding-bottom: var(--space-5);
    border-bottom: 1px solid var(--color-border);

    dt {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
    }

    dd {
      margin-top: 2px;
      font-size: var(--text-sm);
      font-weight: var(--font-weight-medium);
      font-variant-numeric: tabular-nums;
    }
  }

  &__timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  &__update {
    position: relative;
    display: flex;
    gap: var(--space-4);

    &:not(:last-child)::before {
      position: absolute;
      top: 1.125rem;
      bottom: calc(var(--space-5) * -1 + 0.25rem);
      left: 0.21875rem;
      width: 1px;
      content: '';
      background: var(--color-border);
    }
  }

  &__node {
    z-index: 1;
    flex-shrink: 0;
    width: 0.5rem;
    height: 0.5rem;
    margin-top: 0.4375rem;
    background: var(--color-surface);
    border: 1.5px solid var(--color-text-disabled);
    border-radius: var(--radius-full);
  }

  &__update--latest &__node {
    background: var(--tone);
    border-color: var(--tone);
  }

  &--ongoing &__update--latest &__node {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 20%, transparent);
  }

  &__entry {
    min-width: 0;
  }

  &__phase {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    align-items: baseline;
    font-size: var(--text-sm);

    strong {
      font-weight: var(--font-weight-semibold);
    }

    time {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
      font-variant-numeric: tabular-nums;
    }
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

@keyframes blink {
  50% {
    opacity: 0.4;
  }
}

@media (max-width: 640px) {
  .incident__summary {
    flex-wrap: wrap;
    gap: var(--space-3);
    padding: var(--space-4);
  }

  .incident__main {
    flex-basis: calc(100% - 2rem - var(--space-3) * 2 - 1rem);
  }

  .incident__state {
    margin-left: calc(2rem + var(--space-3));
  }

  .incident__caret {
    display: none;
  }

  .incident__body {
    padding: var(--space-1) var(--space-4) var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .incident__state-dot {
    animation: none !important;
  }
}
</style>
