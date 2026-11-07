import { computed, onMounted, onUnmounted, ref } from 'vue';

/**
 * Más filtros que esto justifican el drawer aunque sobre ancho: una fila de
 * cuatro campos deja de leerse como parte del encabezado y empieza a competir
 * con el contenido.
 */
const INLINE_FILTER_LIMIT = 3;

/**
 * Lo mínimo que este composable necesita del config. Se declara acá y no como
 * `FilterItem[]` para no atar un composable de layout a la forma exacta del
 * componente que lo consume.
 */
interface InlineFilterConfig {
  readonly value: { readonly length: number };
}

interface InlineFilterBreakpoints {
  two: number;
  three: number;
}

const DEFAULT_BREAKPOINTS: InlineFilterBreakpoints = { two: 768, three: 1024 };

export function useInlineFilters(
  config: InlineFilterConfig,
  breakpoints: InlineFilterBreakpoints = DEFAULT_BREAKPOINTS
) {
  const viewportWidth = ref(window.innerWidth);

  const updateViewportWidth = () => {
    viewportWidth.value = window.innerWidth;
  };

  onMounted(() => {
    window.addEventListener('resize', updateViewportWidth, { passive: true });
  });

  onUnmounted(() => {
    window.removeEventListener('resize', updateViewportWidth);
  });

  /**
   * Los filtros se muestran en la misma página mientras entren. Dos campos
   * caben desde `md`; tres necesitan el ancho de `lg` para no apretarse.
   * Pasado el límite, o cuando la ventana se angosta, vuelve el botón + drawer.
   */
  const filtersInline = computed(() => {
    const count = config.value.length;

    if (count === 0 || count > INLINE_FILTER_LIMIT) {
      return false;
    }

    return viewportWidth.value >= (count >= 3 ? breakpoints.three : breakpoints.two);
  });

  const inlineFilterGridClass = computed(() => {
    const count = config.value.length;

    if (count >= 3) {
      return 'grid grid-cols-3';
    }

    if (count === 2) {
      return 'grid grid-cols-2';
    }

    return 'grid grid-cols-1';
  });

  /** Mantiene los filtros compactos: no deben abarcar todo el ancho del header. */
  const inlineFilterContainerClass = computed(() => {
    const count = config.value.length;

    if (count >= 3) {
      return 'w-full max-w-xl';
    }

    if (count === 2) {
      return 'w-full max-w-md';
    }

    return 'w-full max-w-xs';
  });

  return {
    filtersInline,
    inlineFilterGridClass,
    inlineFilterContainerClass
  };
}
