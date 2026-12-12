<script setup lang="ts">
interface Props {
  series: number[];
}

const props = defineProps<Props>();
const gradientId = `sparkline-${useId()}`;

const WIDTH = 120;
const HEIGHT = 32;

const geometry = computed(() => {
  const values = props.series;
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const step = WIDTH / (values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = HEIGHT - 3 - (value / max) * (HEIGHT - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(' ');
  return { line, area: `0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}` };
});
</script>

<template>
  <svg
    class="sparkline"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    preserveAspectRatio="none"
    aria-hidden="true">
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" class="sparkline__stop sparkline__stop--top" />
        <stop offset="100%" class="sparkline__stop" />
      </linearGradient>
    </defs>
    <template v-if="geometry">
      <polygon class="sparkline__area" :points="geometry.area" :fill="`url(#${gradientId})`" />
      <polyline class="sparkline__line" :points="geometry.line" />
    </template>
    <line v-else class="sparkline__empty" x1="0" :y1="HEIGHT / 2" :x2="WIDTH" :y2="HEIGHT / 2" />
  </svg>
</template>

<style scoped lang="scss">
.sparkline {
  width: 7.5rem;
  height: 2rem;
  overflow: visible;

  &__line {
    fill: none;
    stroke: var(--tone, var(--color-primary));
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  &__stop {
    stop-color: var(--tone, var(--color-primary));
    stop-opacity: 0;

    &--top {
      stop-opacity: 0.22;
    }
  }

  &__empty {
    stroke: var(--color-border);
    stroke-dasharray: 3 4;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
}
</style>
