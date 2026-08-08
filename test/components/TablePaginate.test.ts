import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import TablePaginate from '@/components/TablePaginate.vue';

/**
 * `TablePaginate` decides its own columns from `showDetails`, and it used to do that by
 * calling `unshift` and `splice` on the `fields` prop — mutating an array that belongs
 * to whoever rendered the table.
 *
 * The parent is never told. Its own array changes shape underneath it, so a view that
 * reuses one `fields` array across two tables, or reads it back after toggling details,
 * sees columns it never added. ESLint reported it twice as `vue/no-mutating-props`, and
 * it sat unnoticed among the other errors.
 *
 * The assertion is on the caller's array, not on the rendering: the rendered column is
 * correct either way, which is exactly why this was invisible.
 */

const emptyPage = () =>
  Promise.resolve({ data: { data: [], current_page: 1, last_page: 1, total: 0, per_page: 10 } });

function mountTable(fields: Array<{ key: string; name: string }>, showDetails = false) {
  return mount(TablePaginate, {
    props: { fields, fetchData: vi.fn(emptyPage), showDetails },
    global: { stubs: { Loading: true } },
  });
}

describe('TablePaginate.vue', () => {
  it('does not mutate the fields array it was given when details are switched on', async () => {
    const fields = [{ key: 'amount', name: 'Monto' }];
    const wrapper = mountTable(fields, false);

    await wrapper.setProps({ showDetails: true });
    await wrapper.vm.$nextTick();

    expect(fields).toHaveLength(1);
    expect(fields.map((f) => f.key)).toEqual(['amount']);
  });

  it('does not mutate the fields array when details are switched back off', async () => {
    const fields = [{ key: 'amount', name: 'Monto' }];
    const wrapper = mountTable(fields, false);

    await wrapper.setProps({ showDetails: true });
    await wrapper.setProps({ showDetails: false });
    await wrapper.vm.$nextTick();

    expect(fields).toHaveLength(1);
    expect(fields.map((f) => f.key)).toEqual(['amount']);
  });

  it('renders the details column only while showDetails is on', async () => {
    const fields = [{ key: 'amount', name: 'Monto' }];
    const wrapper = mountTable(fields, false);

    expect(wrapper.findAll('thead th')).toHaveLength(1);

    await wrapper.setProps({ showDetails: true });
    expect(wrapper.findAll('thead th')).toHaveLength(2);

    await wrapper.setProps({ showDetails: false });
    expect(wrapper.findAll('thead th')).toHaveLength(1);
  });
});
