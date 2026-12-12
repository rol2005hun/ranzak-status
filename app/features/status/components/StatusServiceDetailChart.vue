<script setup lang="ts">
import type { LatencyPoint } from '../types/status.types';

interface Props {
  points: LatencyPoint[];
}

const props = defineProps<Props>();
const { t } = useI18n();
const { formatTime } = useStatusFormat();
const gradientId = `detail-chart-${useId()}`;

const WIDTH = 800;
const HEIGHT = 200;
const PAD_TOP = 16;
const PAD_BOTTOM = 16;

const plotRef = ref<HTMLElement | null>(null);
const hoveredIndex = ref<number | null>(null);

const values = computed(() => props.points.map((point) => point.latencyMs ?? 0));

const maxValue = computed(() => {
  if (values.value.length === 0) return 0;
  return Math.max(...values.value, 1);
});

const ticks = computed(() => {
  const max = maxValue.value;
  if (max === 0) return [];
  return [max, Math.round(max / 2), 0];
});

const coords = computed(() => {
  const list = values.value;
  if (list.length < 2) return [];
  const max = maxValue.value;
  const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const step = WIDTH / (list.length - 1);
  return list.map((value, index) => ({
    x: index * step,
    y: HEIGHT - PAD_BOTTOM - (value / max) * innerHeight
  }));
});

const geometry = computed(() => {
  if (coords.value.length < 2) return null;
  const line = coords.value.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const area = `0,${HEIGHT - PAD_BOTTOM} ${line} ${WIDTH},${HEIGHT - PAD_BOTTOM}`;
  return { line, area };
});

const activePoint = computed(() => {
  const idx = hoveredIndex.value;
  if (idx === null) return null;
  const point = props.points[idx];
  const coord = coords.value[idx];
  if (!point || !coord) return null;
  return {
    point,
    xPercent: (coord.x / WIDTH) * 100,
    yPercent: (coord.y / HEIGHT) * 100,
    flipLeft: coord.x / WIDTH > 0.72
  };
});

function handlePointerMove(event: PointerEvent): void {
  const el = plotRef.value;
  if (!el || props.points.length < 2) return;
  const rect = el.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  hoveredIndex.value = Math.round(ratio * (props.points.length - 1));
}

function handlePointerLeave(): void {
  hoveredIndex.value = null;
}

function formatLatency(value: number | null): string {
  return value === null ? t('status.service.noLatency') : t('status.service.latency', { value });
}
</script>

<template>
  <div class="detail-chart">
    <div v-if="ticks.length > 0" class="detail-chart__y-axis" aria-hidden="true">
      <span v-for="tick in ticks" :key="tick">{{ tick }} ms</span>
    </div>
    <div
      ref="plotRef"
      class="detail-chart__plot"
      @pointermove="handlePointerMove"
      @pointerleave="handlePointerLeave">
      <svg
        class="detail-chart__svg"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        preserveAspectRatio="none"
        aria-hidden="true">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" class="detail-chart__stop detail-chart__stop--top" />
            <stop offset="100%" class="detail-chart__stop" />
          </linearGradient>
        </defs>
        <line
          v-for="fraction in [0, 0.5, 1]"
          :key="fraction"
          class="detail-chart__grid"
          x1="0"
          :x2="WIDTH"
          :y1="PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) * fraction"
          :y2="PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) * fraction" />
        <template v-if="geometry">
          <polygon :points="geometry.area" :fill="`url(#${gradientId})`" />
          <polyline class="detail-chart__line" :points="geometry.line" />
        </template>
        <line
          v-else
          class="detail-chart__empty"
          x1="0"
          :y1="HEIGHT / 2"
          :x2="WIDTH"
          :y2="HEIGHT / 2" />
      </svg>

      <template v-if="activePoint">
        <span
          class="detail-chart__cursor"
          :style="{ left: `${activePoint.xPercent}%` }"
          aria-hidden="true" />
        <span
          class="detail-chart__dot"
          :style="{ left: `${activePoint.xPercent}%`, top: `${activePoint.yPercent}%` }"
          aria-hidden="true" />
        <div
          class="detail-chart__tooltip"
          :class="{ 'detail-chart__tooltip--left': activePoint.flipLeft }"
          :style="{ left: `${activePoint.xPercent}%`, top: `${activePoint.yPercent}%` }">
          <strong>{{ formatLatency(activePoint.point.latencyMs) }}</strong>
          <time :datetime="activePoint.point.timestamp">
            {{ formatTime(activePoint.point.timestamp) }}
          </time>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.detail-chart {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-3);
  align-items: stretch;

  &__y-axis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-block: 6px;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__plot {
    position: relative;
    touch-action: none;
    cursor: crosshair;
  }

  &__svg {
    display: block;
    width: 100%;
    height: 12rem;
    overflow: visible;
  }

  &__grid {
    stroke: var(--color-border);
    stroke-dasharray: 4 4;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  &__line {
    fill: none;
    stroke: var(--tone, var(--color-primary));
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  &__stop {
    stop-color: var(--tone, var(--color-primary));
    stop-opacity: 0;

    &--top {
      stop-opacity: 0.25;
    }
  }

  &__empty {
    stroke: var(--color-border);
    stroke-dasharray: 4 6;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  &__cursor {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    pointer-events: none;
    background: color-mix(in srgb, var(--tone, var(--color-primary)) 45%, transparent);
    transform: translateX(-50%);
  }

  &__dot {
    position: absolute;
    width: 0.625rem;
    height: 0.625rem;
    pointer-events: none;
    background: var(--tone, var(--color-primary));
    border: 2px solid var(--color-surface);
    border-radius: var(--radius-full);
    transform: translate(-50%, -50%);
  }

  &__tooltip {
    position: absolute;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 0.375rem var(--space-3);
    font-size: var(--text-xs);
    pointer-events: none;
    white-space: nowrap;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);
    transform: translate(0.75rem, -50%);

    &--left {
      transform: translate(calc(-100% - 0.75rem), -50%);
    }

    strong {
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
      font-variant-numeric: tabular-nums;
    }

    time {
      font-family: var(--font-mono);
      font-size: var(--text-2xs);
      color: var(--color-text-secondary);
    }
  }
}

@media (max-width: 639px) {
  .detail-chart__svg {
    height: 9rem;
  }
}
</style>
