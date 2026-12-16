import { describe, it, expect } from 'vitest';
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime';

import StatusSlaExport from '@/features/status/components/StatusSlaExport.vue';

mockNuxtImport('useI18n', () => {
  return () => ({
    t: (key: string) => key,
    locale: ref('en')
  });
});

describe('StatusSlaExport', () => {
  it('renders month selector and JSON/CSV export links', async () => {
    const wrapper = await mountSuspended(StatusSlaExport);
    const select = wrapper.find('#sla-month');
    expect(select.exists()).toBe(true);
    const options = select.findAll('option');
    expect(options).toHaveLength(3);

    const links = wrapper.findAll('a.sla-export__btn');
    expect(links).toHaveLength(2);
    expect(links[0]?.attributes('href')).toContain('format=json');
    expect(links[1]?.attributes('href')).toContain('format=csv');
  });

  it('updates export URLs when selecting a different month', async () => {
    const wrapper = await mountSuspended(StatusSlaExport, {
      props: { compact: true }
    });
    expect(wrapper.find('.sla-export__subtitle').exists()).toBe(false);

    const select = wrapper.find('#sla-month');
    const options = select.findAll('option');
    const secondMonth = options[1]?.attributes('value') ?? '';
    await select.setValue(secondMonth);

    const links = wrapper.findAll('a.sla-export__btn');
    expect(links[0]?.attributes('href')).toContain(`month=${secondMonth}`);
    expect(links[1]?.attributes('download')).toBe(`sla-report-${secondMonth}.csv`);
  });
});
