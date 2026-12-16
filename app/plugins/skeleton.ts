import type { Directive, DirectiveBinding } from 'vue';

import type { SkeletonDirectiveValue } from '@/types/skeleton.types';

function shouldMask(value: SkeletonDirectiveValue): boolean {
  return value === true;
}

function applyMask(el: HTMLElement, active: boolean): void {
  el.classList.toggle('app-skeleton-mask', active);
  if (active) {
    el.setAttribute('aria-busy', 'true');
  } else {
    el.removeAttribute('aria-busy');
  }
}

const skeletonDirective: Directive<HTMLElement, SkeletonDirectiveValue> = {
  mounted(el: HTMLElement, binding: DirectiveBinding<SkeletonDirectiveValue>): void {
    applyMask(el, shouldMask(binding.value));
  },
  updated(el: HTMLElement, binding: DirectiveBinding<SkeletonDirectiveValue>): void {
    applyMask(el, shouldMask(binding.value));
  },
  getSSRProps(binding: DirectiveBinding<SkeletonDirectiveValue>): Record<string, unknown> {
    if (!shouldMask(binding.value)) return {};
    return {
      class: 'app-skeleton-mask',
      'aria-busy': 'true'
    };
  }
};

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('skeleton', skeletonDirective);
});
