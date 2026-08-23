import { describe, it, expect, vi, afterEach } from 'vitest';
import { defineComponent, h } from 'vue';
import { render, screen } from '@testing-library/vue';
import { useMediaQuery, useIsMobile } from '@/composables/useMediaQuery';

type Listener = (event: MediaQueryListEvent) => void;

/** Un `MediaQueryList` de mentira al que se le puede disparar el `change`. */
const stubMatchMedia = (matches: boolean) => {
  const listeners: Listener[] = [];
  const mql = {
    matches,
    addEventListener: vi.fn((_: string, fn: Listener) => listeners.push(fn)),
    removeEventListener: vi.fn((_: string, fn: Listener) => {
      const index = listeners.indexOf(fn);
      if (index >= 0) listeners.splice(index, 1);
    })
  };
  const matchMedia = vi.fn().mockReturnValue(mql);
  vi.stubGlobal('matchMedia', matchMedia);

  return {
    mql,
    matchMedia,
    emit: (next: boolean) => listeners.forEach((fn) => fn({ matches: next } as MediaQueryListEvent))
  };
};

/** Monta el composable y expone su valor como texto, que es lo que se puede aserir. */
const mountWith = (query: string) =>
  render(
    defineComponent({
      setup() {
        const matches = useMediaQuery(query);
        return () => h('span', { 'data-testid': 'result' }, String(matches.value));
      }
    })
  );

const result = () => screen.getByTestId('result').textContent;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
  it('arranca con lo que dice el navegador', () => {
    stubMatchMedia(true);

    mountWith('(max-width: 767.98px)');

    expect(result()).toBe('true');
  });

  it('reacciona cuando la consulta cambia con la aplicación abierta', async () => {
    const { emit } = stubMatchMedia(false);
    const { rerender } = mountWith('(max-width: 767.98px)');

    emit(true);
    await rerender({});

    expect(result()).toBe('true');
  });

  it('se desuscribe al desmontar', () => {
    const { mql } = stubMatchMedia(true);
    const { unmount } = mountWith('(max-width: 767.98px)');

    unmount();

    expect(mql.removeEventListener).toHaveBeenCalled();
  });

  it('no explota si el navegador no tiene matchMedia', () => {
    // jsdom no lo trae, y es exactamente el entorno donde corre esta suite.
    vi.stubGlobal('matchMedia', undefined);

    expect(() => mountWith('(max-width: 767.98px)')).not.toThrow();
    expect(result()).toBe('false');
  });

  it('useIsMobile pregunta por el breakpoint md de Tailwind', () => {
    const { matchMedia } = stubMatchMedia(false);

    render(
      defineComponent({
        setup() {
          const isMobile = useIsMobile();
          return () => h('span', String(isMobile.value));
        }
      })
    );

    expect(matchMedia).toHaveBeenCalledWith('(max-width: 767.98px)');
  });
});
