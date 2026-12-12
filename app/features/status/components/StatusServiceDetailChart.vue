<script setup lang="ts">
interface Props {
  series: number[];
}

const props = defineProps<Props>();
const gradientId = `detail-chart-${useId()}`;

const WIDTH = 800;
const HEIGHT = 200;
const PAD_TOP = 16;
const PAD_BOTTOM = 16;

const maxValue = computed(() => {
  if (props.series.length === 0) return 0;
  return Math.max(...props.series, 1);
});

const ticks = computed(() => {
  const max = maxValue.value;
  if (max === 0) return [];
  return [max, Math.round(max / 2), 0];
});

const geometry = computed(() => {
  const values = props.series;
  if (values.length < 2) return null;
  const max = maxValue.value;
  const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const step = WIDTH / (values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = HEIGHT - PAD_BOTTOM - (value / max) * innerHeight;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(' ');
  const area = `0,${HEIGHT - PAD_BOTTOM} ${line} ${WIDTH},${HEIGHT - PAD_BOTTOM}`;
  return { line, area };
});
</script>

<template>
  <div class="detail-chart">
    <div v-if="ticks.length > 0" class="detail-chart__y-axis" aria-hidden="true">
      <span v-for="tick in ticks" :key="tick">{{ tick }} ms</span>
    </div>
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

  &__svg {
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
}

@media (max-width: 639px) {
  .detail-chart__svg {
    height: 9rem;
  }
}
</style>
