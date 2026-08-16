import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import userEvent from '@testing-library/user-event';
import TablePaginate from '@/components/TablePaginate.vue';

const stubs = { 'v-icon': true };

/** A page envelope shaped the way the repositories actually return it. */
const page = (over: Record<string, unknown> = {}) => ({
  from: 1,
  to: 0,
  current_page: 1,
  data: [] as Record<string, unknown>[],
  total: 0,
  per_page: 10,
  last_page: 1,
  ...over
});

const FIELDS = [
  { key: 'name', name: 'Detalle' },
  { key: 'amount', name: 'Monto' }
];

function mountTable(
  fields: Array<{ key: string; name: string }> = FIELDS,
  showDetails = false,
  fetchData = vi.fn(() => Promise.resolve(page()))
) {
  const utils = render(TablePaginate, {
    props: { fields, fetchData, showDetails },
    global: { stubs }
  });
  return { ...utils, fetchData };
}

const pager = () => screen.getByRole('navigation', { name: 'Table navigation' });
const pagerButtons = () => within(within(pager()).getByRole('list')).getAllByRole('button');

describe('TablePaginate.vue', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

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
  describe('columns', () => {
    it('does not mutate the fields array it was given when details are switched on', async () => {
      const fields = [{ key: 'amount', name: 'Monto' }];
      const { rerender } = mountTable(fields, false);

      await rerender({ showDetails: true });

      expect(fields).toHaveLength(1);
      expect(fields.map((f) => f.key)).toEqual(['amount']);
    });

    it('does not mutate the fields array when details are switched back off', async () => {
      const fields = [{ key: 'amount', name: 'Monto' }];
      const { rerender } = mountTable(fields, false);

      await rerender({ showDetails: true });
      await rerender({ showDetails: false });

      expect(fields).toHaveLength(1);
      expect(fields.map((f) => f.key)).toEqual(['amount']);
    });

    it('renders the details column only while showDetails is on', async () => {
      const fields = [{ key: 'amount', name: 'Monto' }];
      const { rerender } = mountTable(fields, false);

      expect(screen.getAllByRole('columnheader')).toHaveLength(1);

      await rerender({ showDetails: true });
      expect(screen.getAllByRole('columnheader')).toHaveLength(2);

      await rerender({ showDetails: false });
      expect(screen.getAllByRole('columnheader')).toHaveLength(1);
    });

    it('names the columns after the fields it was given', () => {
      mountTable();

      expect(screen.getByRole('columnheader', { name: 'Detalle' })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Monto' })).toBeInTheDocument();
    });

    it('never duplicates a details column the caller already supplied', async () => {
      const fields = [
        { key: 'details', name: '' },
        { key: 'amount', name: 'Monto' }
      ];
      const { rerender } = mountTable(fields, false);

      // Without showDetails the stale entry is dropped entirely.
      expect(screen.getAllByRole('columnheader')).toHaveLength(1);

      await rerender({ showDetails: true });
      expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    });
  });

  describe('loading data', () => {
    it('asks for the first page as soon as it appears', () => {
      const { fetchData } = mountTable();

      expect(fetchData).toHaveBeenCalledWith({ page: 1, per_page: 10 });
    });

    it('tells the user it is working while the request is in flight', async () => {
      mountTable(FIELDS, false, vi.fn(() => new Promise(() => {})));
      await nextTick();

      expect(screen.getByText('Cargando datos...')).toBeInTheDocument();
    });

    it('says so when there is nothing to show', async () => {
      mountTable();
      await flushPromises();

      expect(screen.getByText('No hay datos disponibles.')).toBeInTheDocument();
    });

    it('renders a row per record', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(page({
        data: [
          { name: 'Plaza Vea', amount: '120.00' },
          { name: 'Rappi', amount: '35.50' }
        ],
        total: 2,
        to: 2
      }))));

      await flushPromises();

      expect(screen.getByText('Plaza Vea')).toBeInTheDocument();
      expect(screen.getByText('35.50')).toBeInTheDocument();
    });

    it('recovers from a failing request instead of staying stuck on loading', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.reject(new Error('500'))));
      await flushPromises();

      expect(screen.getByText('No hay datos disponibles.')).toBeInTheDocument();
      expect(screen.queryByText('Cargando datos...')).toBeNull();
    });
  });

  describe('pagination', () => {
    const threePages = (over: Record<string, unknown> = {}) =>
      page({ data: [{ name: 'A', amount: '1' }], total: 30, last_page: 3, to: 10, ...over });

    it('stays out of the way when there is nothing to page through', async () => {
      mountTable();
      await flushPromises();

      expect(screen.queryByRole('navigation', { name: 'Table navigation' })).toBeNull();
    });

    it('reports which slice of the total is on screen', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(threePages())));
      await flushPromises();

      expect(within(pager()).getByText('1-10')).toBeInTheDocument();
      expect(within(pager()).getByText('30')).toBeInTheDocument();
    });

    /**
     * What a phone gets instead of the numbered list, which reaches fifteen
     * 36 px buttons — 540 px of row on a 360 px screen. The four arrows still
     * reach any page, first and last included, so nothing is lost but the jump.
     */
    it('says where the user is standing, for a screen with no room for the page list', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(threePages({ current_page: 2 }))));
      await flushPromises();

      expect(within(pager()).getByText('2 / 3')).toBeInTheDocument();
    });

    it('requests the page the user picked', async () => {
      const fetchData = vi.fn(() => Promise.resolve(threePages()));
      mountTable(FIELDS, false, fetchData);
      await flushPromises();

      await userEvent.click(within(pager()).getByRole('button', { name: '3' }));

      expect(fetchData).toHaveBeenLastCalledWith({ page: 3, per_page: 10 });
    });

    it('cannot go back from the first page', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(threePages())));
      await flushPromises();

      const [first, previous] = pagerButtons();

      expect(first).toBeDisabled();
      expect(previous).toBeDisabled();
    });

    it('cannot go forward from the last page', async () => {
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(threePages({ current_page: 3 }))));
      await flushPromises();

      const buttons = pagerButtons();

      expect(buttons.at(-1)).toBeDisabled();
      expect(buttons.at(-2)).toBeDisabled();
    });

    it('steps forward one page at a time', async () => {
      const fetchData = vi.fn(() => Promise.resolve(threePages({ current_page: 2 })));
      mountTable(FIELDS, false, fetchData);
      await flushPromises();

      await userEvent.click(pagerButtons().at(-2) as HTMLElement);

      expect(fetchData).toHaveBeenLastCalledWith({ page: 3, per_page: 10 });
    });

    it('re-requests the page it is already on when refreshed', async () => {
      const fetchData = vi.fn(() => Promise.resolve(threePages({ current_page: 2 })));
      mountTable(FIELDS, false, fetchData);
      await flushPromises();

      await userEvent.click(screen.getByTitle('Refrescar datos'));

      expect(fetchData).toHaveBeenLastCalledWith({ page: 2, per_page: 10 });
    });

    it('cannot be refreshed while a request is already running', async () => {
      const fetchData = vi.fn(() => new Promise(() => {}));
      mountTable(FIELDS, false, fetchData);
      await nextTick();

      expect(screen.getByTitle('Refrescar datos')).toBeDisabled();
    });
  });

  describe('page list', () => {
    const withPages = (last_page: number, current_page = 1) =>
      mountTable(FIELDS, false, vi.fn(() => Promise.resolve(page({
        data: [{ name: 'A', amount: '1' }],
        total: last_page * 10,
        last_page,
        current_page,
        to: 10
      }))));

    it('lists every page while they still fit', async () => {
      withPages(15);
      await flushPromises();

      expect(within(pager()).getByRole('button', { name: '15' })).toBeInTheDocument();
      expect(within(pager()).queryByText('...')).toBeNull();
    });

    it('collapses the middle once there are too many pages', async () => {
      withPages(20);
      await flushPromises();

      expect(within(pager()).getByRole('button', { name: '5' })).toBeInTheDocument();
      expect(within(pager()).getByRole('button', { name: '16' })).toBeInTheDocument();
      expect(within(pager()).queryByRole('button', { name: '10' })).toBeNull();
      expect(within(pager()).getByText('...')).toBeInTheDocument();
    });

    it('keeps the current page reachable when it falls in the collapsed middle', async () => {
      withPages(20, 10);
      await flushPromises();

      expect(within(pager()).getByRole('button', { name: '10' })).toBeInTheDocument();
    });

    // CHARACTERISATION — the builder pushes an ellipsis on either side of the
    // current page, then dedupes the whole list through a Set. Since both are the
    // same '...' string, only the first survives, so the gap between the current
    // page and the trailing block renders with no ellipsis at all.
    it('renders a single ellipsis even when two were intended', async () => {
      withPages(20, 10);
      await flushPromises();

      expect(within(pager()).getAllByText('...')).toHaveLength(1);
    });
  });

  describe('slots', () => {
    const oneRow = () => Promise.resolve(page({
      data: [{ name: 'Plaza Vea', amount: '120.00', child_transactions: [] }],
      total: 1,
      to: 1
    }));

    it('lets the caller render a cell its own way', async () => {
      render(TablePaginate, {
        props: { fields: FIELDS, fetchData: vi.fn(oneRow), showDetails: false },
        slots: { 'cell(amount)': '<template #="{ value }"><b>S/ {{ value }}</b></template>' },
        global: { stubs }
      });

      await flushPromises();

      expect(screen.getByText('S/ 120.00')).toBeInTheDocument();
    });

    it('lets the caller replace the table entirely', async () => {
      render(TablePaginate, {
        props: { fields: FIELDS, fetchData: vi.fn(oneRow), showDetails: false },
        slots: { 'custom-display': '<ul><li>Vista propia</li></ul>' },
        global: { stubs }
      });

      await flushPromises();

      expect(screen.getByText('Vista propia')).toBeInTheDocument();
      expect(screen.queryByRole('columnheader')).toBeNull();
    });

    it('renders a header region only when the caller fills it', async () => {
      render(TablePaginate, {
        props: { fields: FIELDS, fetchData: vi.fn(oneRow), showDetails: false },
        slots: { header: '<h2>Movimientos</h2>' },
        global: { stubs }
      });

      await flushPromises();

      expect(screen.getByRole('heading', { name: 'Movimientos' })).toBeInTheDocument();
    });

    it('expands a row into its accordion content and folds it back', async () => {
      const { container } = render(TablePaginate, {
        props: { fields: FIELDS, fetchData: vi.fn(oneRow), showDetails: true },
        slots: { 'accordion-content': '<p>Sub movimientos</p>' },
        global: { stubs }
      });
      await flushPromises();

      const toggle = container.querySelector('tbody v-icon-stub') as HTMLElement;
      await userEvent.click(toggle);
      expect(screen.getByText('Sub movimientos')).toBeInTheDocument();

      await userEvent.click(toggle);
      expect(screen.queryByText('Sub movimientos')).toBeNull();
    });
  });
});
