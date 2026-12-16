import { describe, it, expect } from 'vitest';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import { defineComponent } from 'vue';

import AppSkeleton from '@/components/shared/Skeleton.vue';

describe('AppSkeleton', () => {
  it('renders standalone shimmer placeholder when no slot is provided', async () => {
    const wrapper = await mountSuspended(AppSkeleton, {
      props: { width: '10rem', height: '2rem', radius: 'lg' }
    });
    const el = wrapper.find('.app-skeleton');
    expect(el.exists()).toBe(true);
    expect(el.classes()).toContain('app-skeleton-shimmer');
    expect(el.attributes('style')).toContain('width: 10rem');
    expect(el.attributes('style')).toContain('height: 2rem');
  });

  it('renders multiple lines when lines prop is greater than 1', async () => {
    const wrapper = await mountSuspended(AppSkeleton, {
      props: { variant: 'text', lines: 3 }
    });
    expect(wrapper.findAll('.app-skeleton')).toHaveLength(3);
    expect(wrapper.find('.app-skeleton--last-line').exists()).toBe(true);
  });

  it('automatically shows skeleton when value is null or undefined and reveals slot when loaded', async () => {
    const wrapper = await mountSuspended(AppSkeleton, {
      props: { value: null },
      slots: { default: () => 'Loaded content' }
    });
    expect(wrapper.find('.app-skeleton').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('Loaded content');

    await wrapper.setProps({ value: 'ready' });
    expect(wrapper.find('.app-skeleton').exists()).toBe(false);
    expect(wrapper.text()).toContain('Loaded content');
  });

  it('respects explicit loading prop over slot content', async () => {
    const wrapper = await mountSuspended(AppSkeleton, {
      props: { loading: true },
      slots: { default: () => 'Visible after load' }
    });
    expect(wrapper.find('.app-skeleton').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('Visible after load');

    await wrapper.setProps({ loading: false });
    expect(wrapper.find('.app-skeleton').exists()).toBe(false);
    expect(wrapper.text()).toContain('Visible after load');
  });
});

describe('v-skeleton directive', () => {
  it('toggles mask class and aria-busy attribute', async () => {
    const Host = defineComponent({
      props: {
        pending: { type: Boolean, required: true }
      },
      template: '<div v-skeleton="pending" class="target">Data</div>'
    });

    const wrapper = await mountSuspended(Host, {
      props: { pending: true }
    });
    const target = wrapper.find('.target');
    expect(target.classes()).toContain('app-skeleton-mask');
    expect(target.attributes('aria-busy')).toBe('true');

    await wrapper.setProps({ pending: false });
    expect(target.classes()).not.toContain('app-skeleton-mask');
    expect(target.attributes('aria-busy')).toBeUndefined();
  });
});
