import { describe, expect, it } from 'vitest';
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime';

import StatusCommandPalette from '@/features/status/components/StatusCommandPalette.vue';

mockNuxtImport('useI18n', () => {
  return () => ({
    t: (key: string) => key,
    locale: ref('en')
  });
});

describe('StatusCommandPalette', () => {
  it('opens on trigger click, filters items, and emits refresh', async () => {
    const wrapper = await mountSuspended(StatusCommandPalette, {
      global: {
        stubs: {
          Teleport: true
        }
      }
    });

    expect(wrapper.find('.palette').exists()).toBe(false);
    await wrapper.find('.palette-trigger').trigger('click');
    expect(wrapper.find('.palette').exists()).toBe(true);

    const input = wrapper.find('.palette__input');
    await input.setValue('refresh');
    const items = wrapper.findAll('.palette__item');
    expect(items.length).toBeGreaterThan(0);

    await items[0]?.trigger('click');
    expect(wrapper.emitted('refresh')).toBeTruthy();
    expect(wrapper.find('.palette').exists()).toBe(false);
  });

  it('opens on Ctrl+K and closes on Escape', async () => {
    const wrapper = await mountSuspended(StatusCommandPalette, {
      global: {
        stubs: {
          Teleport: true
        }
      }
    });

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    await nextTick();
    expect(wrapper.find('.palette').exists()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('.palette').exists()).toBe(false);
  });
});
