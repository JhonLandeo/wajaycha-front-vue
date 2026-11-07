import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { nextTick, ref } from 'vue';
import { withSetup } from '../helpers/withSetup';
import { useInlineFilters } from '@/composables/useInlineFilters';

const configOf = (count: number) =>
  ref(Array.from({ length: count }, (_, index) => ({ key: String(index) })));

const setViewport = async (width: number) => {
  window.innerWidth = width;
  window.dispatchEvent(new Event('resize'));
  await nextTick();
};

beforeEach(() => {
  window.innerWidth = 1280;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useInlineFilters', () => {
  it('no propone filtros inline cuando no hay ninguno', () => {
    const [state] = withSetup(() => useInlineFilters(configOf(0)));

    expect(state.filtersInline.value).toBe(false);
  });

  it('muestra dos filtros inline desde md', async () => {
    const [state] = withSetup(() => useInlineFilters(configOf(2)));

    await setViewport(767);
    expect(state.filtersInline.value).toBe(false);

    await setViewport(768);
    expect(state.filtersInline.value).toBe(true);
  });

  it('exige lg cuando son tres filtros', async () => {
    const [state] = withSetup(() => useInlineFilters(configOf(3)));

    await setViewport(1023);
    expect(state.filtersInline.value).toBe(false);

    await setViewport(1024);
    expect(state.filtersInline.value).toBe(true);
  });

  it('manda al drawer cuando hay más de tres, aunque sobre ancho', () => {
    const [state] = withSetup(() => useInlineFilters(configOf(4)));

    expect(state.filtersInline.value).toBe(false);
  });

  it('acepta breakpoints propios para un header más cargado', async () => {
    const [state] = withSetup(() =>
      useInlineFilters(configOf(3), { two: 900, three: 1200 })
    );

    await setViewport(1199);
    expect(state.filtersInline.value).toBe(false);

    await setViewport(1200);
    expect(state.filtersInline.value).toBe(true);
  });

  it('reacciona al ensanchar la ventana', async () => {
    const [state] = withSetup(() => useInlineFilters(configOf(2)));

    await setViewport(500);
    expect(state.filtersInline.value).toBe(false);

    await setViewport(800);
    expect(state.filtersInline.value).toBe(true);
  });

  it('elige columnas y ancho máximo según la cantidad', () => {
    const [one] = withSetup(() => useInlineFilters(configOf(1)));
    expect(one.inlineFilterGridClass.value).toBe('grid grid-cols-1');
    expect(one.inlineFilterContainerClass.value).toBe('w-full max-w-xs');

    const [two] = withSetup(() => useInlineFilters(configOf(2)));
    expect(two.inlineFilterGridClass.value).toBe('grid grid-cols-2');
    expect(two.inlineFilterContainerClass.value).toBe('w-full max-w-md');

    const [three] = withSetup(() => useInlineFilters(configOf(3)));
    expect(three.inlineFilterGridClass.value).toBe('grid grid-cols-3');
    expect(three.inlineFilterContainerClass.value).toBe('w-full max-w-xl');
  });

  it('quita el listener de resize al desmontar', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const [, app] = withSetup(() => useInlineFilters(configOf(2)));

    app.unmount();

    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
  });
});
