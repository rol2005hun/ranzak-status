<script setup lang="ts">
import type { SkeletonRadius, SkeletonVariant } from '@/types/skeleton.types';

interface Props {
  loading?: boolean;
  value?: unknown;
  variant?: SkeletonVariant;
  width?: string;
  height?: string;
  radius?: SkeletonRadius;
  lines?: number;
  inline?: boolean;
}

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<Props>(), {
  loading: undefined,
  value: undefined,
  variant: 'rect',
  width: undefined,
  height: undefined,
  radius: undefined,
  lines: 1,
  inline: false
});

const slots = useSlots();

const hasSlot = computed<boolean>(() => Boolean(slots.default));

const isSkeletonVisible = computed<boolean>(() => {
  if (!hasSlot.value) return true;
  if (props.loading !== undefined) return props.loading;
  return props.value === null || props.value === undefined;
});

const resolvedRadius = computed<string>(() => {
  if (props.radius) return `var(--radius-${props.radius})`;
  if (props.variant === 'circle' || props.variant === 'pill') return 'var(--radius-full)';
  if (props.variant === 'text') return 'var(--radius-sm)';
  return 'var(--radius-md)';
});

const boxStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {
    borderRadius: resolvedRadius.value
  };
  if (props.width) style.width = props.width;
  if (props.height) style.height = props.height;
  return style;
});

const lineCount = computed<number>(() => Math.max(1, props.lines));
</script>

<template>
  <template v-if="isSkeletonVisible">
    <span
      v-if="props.lines > 1"
      v-bind="$attrs"
      class="app-skeleton-stack"
      :style="props.width ? { width: props.width } : undefined"
      aria-hidden="true">
      <span
        v-for="index in lineCount"
        :key="index"
        class="app-skeleton app-skeleton-shimmer"
        :class="[
          `app-skeleton--${props.variant}`,
          { 'app-skeleton--last-line': index === lineCount && lineCount > 1 }
        ]"
        :style="{
          height: props.height ?? '0.875rem',
          borderRadius: resolvedRadius
        }" />
    </span>
    <span
      v-else
      v-bind="$attrs"
      class="app-skeleton app-skeleton-shimmer"
      :class="[`app-skeleton--${props.variant}`, { 'app-skeleton--inline': props.inline }]"
      :style="boxStyle"
      aria-hidden="true" />
  </template>
  <slot v-else />
</template>

<style scoped lang="scss">
.app-skeleton {
  display: block;
  width: 100%;
  height: 1rem;

  &--inline {
    display: inline-block;
    vertical-align: middle;
  }

  &--text {
    height: 0.875rem;
  }

  &--circle {
    flex-shrink: 0;
    width: 2.5rem;
    height: 2.5rem;
  }

  &--pill {
    height: 1.5rem;
  }

  &--last-line {
    width: 72%;
  }
}

.app-skeleton-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
}
</style>
