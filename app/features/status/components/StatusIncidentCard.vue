<script setup lang="ts">
import type { Incident } from '../types/status.types';

interface Props {
  incident: Incident;
  serviceName: string;
}

const props = defineProps<Props>();
const { t } = useI18n();
const { formatDateTime, formatDuration } = useStatusFormat();

const isOngoing = computed(() => props.incident.resolvedAt === null);
const updates = computed(() => [...props.incident.updates].reverse());
const latest = computed(() => updates.value[0]);

const displayTitle = computed(() => {
  if (props.incident.automatic && props.incident.title.endsWith(' is unreachable')) {
    return t('status.incidents.autoTitle', { service: props.serviceName });
  }
  return props.incident.title;
});

function formatMessage(message: string): string {
  if (!props.incident.automatic) return message;
  if (message === 'The service is responding normally again.') {
    return t('status.incidents.autoResolved');
  }
  const match = message.match(
    /^Automatic monitoring detected (\d+) consecutive failed checks \((.+)\)\.$/
  );
  if (match && match[1] && match[2]) {
    return t('status.incidents.autoDetected', { count: match[1], reason: match[2] });
  }
  return message;
}
</script>

<template>
  <details
    class="incident"
    :class="[`incident--${props.incident.severity}`, { 'incident--ongoing': isOngoing }]"
    :open="isOngoing">
    <summary class="incident__summary">
      <span class="incident__severity">
        <AppIcon
          :name="props.incident.severity === 'outage' ? 'ph:lightning-slash' : 'ph:warning'" />
      </span>
      <span class="incident__main">
        <span class="incident__title">{{ displayTitle }}</span>
        <span class="incident__meta">
          <span class="incident__tag">{{ props.serviceName }}</span>
          <span>{{ formatDateTime(props.incident.startedAt) }}</span>
          <span>·</span>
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
        <li v-for="update in updates" :key="update.id" class="incident__update">
          <span class="incident__node" />
          <div>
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
  --tone-soft: var(--color-warning-light);

  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--tone);
  border-radius: var(--radius-lg);
  transition: border-color var(--transition-fast);

  &--outage {
    --tone: var(--color-danger);
    --tone-soft: var(--color-danger-light);
  }

  &--ongoing {
    background: linear-gradient(120deg, var(--tone-soft), transparent 60%), var(--color-surface);
  }

  &[open] &__caret {
    transform: rotate(180deg);
  }

  &__summary {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-4) var(--space-5);
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }
  }

  &__severity {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    color: var(--tone);
    background: var(--tone-soft);
    border-radius: var(--radius-md);
  }

  &__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  &__title {
    font-family: var(--font-display);
    font-weight: var(--font-weight-semibold);
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    align-items: center;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__tag {
    padding: 0 var(--space-2);
    color: var(--tone);
    background: var(--tone-soft);
    border-radius: var(--radius-sm);
  }

  &__origin {
    color: var(--color-text-disabled);
  }

  &__state {
    flex-shrink: 0;
    font-size: var(--text-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-success);

    &--ongoing {
      color: var(--tone);
    }
  }

  &__caret {
    flex-shrink: 0;
    color: var(--color-text-disabled);
    transition: transform var(--transition-base);
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    padding: 0 var(--space-5) var(--space-5);
  }

  &__facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background: color-mix(in srgb, var(--color-text-primary) 4%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    dt {
      font-size: 0.6875rem;
      color: var(--color-text-disabled);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    dd {
      font-family: var(--font-mono);
      font-size: var(--text-xs);
    }
  }

  &__timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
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
      top: 1.1rem;
      bottom: -1rem;
      left: 0.3125rem;
      width: 1px;
      content: '';
      background: var(--color-border);
    }
  }

  &__node {
    z-index: 1;
    flex-shrink: 0;
    width: 0.625rem;
    height: 0.625rem;
    margin-top: 0.4rem;
    background: var(--tone);
    border-radius: var(--radius-full);
  }

  &__phase {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: baseline;
    font-size: var(--text-sm);

    time {
      font-family: var(--font-mono);
      font-size: var(--text-xs);
      color: var(--color-text-disabled);
    }
  }

  &__message {
    margin-top: var(--space-1);
    font-size: var(--text-sm);
    line-height: var(--leading-relaxed);
    color: var(--color-text-secondary);
    white-space: pre-line;
  }
}
</style>
