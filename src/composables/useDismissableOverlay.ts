import { onMounted, onUnmounted, ref, type Ref } from "vue";

/**
 * Los elementos que el navegador incluye en el recorrido del tabulador.
 *
 * Sin filtro de visibilidad a propósito: `offsetParent` es siempre `null` en
 * jsdom —no hay maquetación— y filtrar por él dejaría la lista vacía en las
 * pruebas mientras se ve correcta en un navegador.
 */
let overlayCounter = 0;

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export interface DismissableOverlayOptions {
  /**
   * El contenedor del diálogo. Recibe el foco al abrir y delimita la trampa
   * del tabulador.
   */
  surface: Ref<HTMLElement | null>;
  /** Se ejecuta UNA sola vez, sin importar por qué vía se cerró el overlay. */
  onDismiss: () => void;
  /** Identificador para la entrada de historial; sólo sirve para depurar. */
  id?: string;
}

/**
 * Todo lo que un overlay necesita para portarse bien en un teléfono, y que no
 * cambia entre un modal a pantalla completa y una hoja que sube desde abajo:
 * foco atrapado, salida por el botón «atrás», fondo congelado.
 *
 * Vive en un composable y no duplicado en cada componente porque cada una de
 * estas piezas se rompe en silencio: nada falla, sólo queda una pantalla que
 * el usuario no puede abandonar sin recargar.
 */
export function useDismissableOverlay({ surface, onDismiss, id }: DismissableOverlayOptions) {
  const visible = ref(true);

  /** El elemento que abrió el overlay, para devolverle el foco al cerrar. */
  let opener: HTMLElement | null = null;

  /**
   * Una entrada de historial propia. El botón «atrás» de Android y el gesto de
   * deslizar desde el borde en iOS disparan el MISMO evento: `popstate`. Sin
   * esta entrada, ese gesto —la forma más común de cerrar algo en móvil—
   * abandona la pantalla entera y se lleva puesto lo que el usuario estaba
   * escribiendo.
   *
   * La URL no cambia, así que `vue-router` resuelve la misma ruta y no navega.
   */
  let ownsHistoryEntry = false;

  /**
   * Identidad de la entrada de historial de ESTE overlay. Al abrir una hoja
   * encima de otra, cada una apila su propia entrada; cuando la hija se cierra,
   * el `popstate` llega a la padre con la entrada de la padre como estado
   * actual. Comparar el estado evita que la padre se cierre detrás de la hija.
   */
  const stateId = id ?? `overlay-${++overlayCounter}`;

  const releaseHistoryEntry = () => {
    if (!ownsHistoryEntry) return;
    ownsHistoryEntry = false;
    window.history.back();
  };

  /**
   * Idempotente a propósito: `history.back()` dispara `popstate` de forma
   * asíncrona, y para entonces el overlay ya se cerró por el camino normal.
   */
  const dismiss = () => {
    if (!visible.value) return;
    visible.value = false;
    document.body.style.overflow = "";
    opener?.focus?.();
    onDismiss();
  };

  const onPopState = (event: PopStateEvent) => {
    if (!ownsHistoryEntry) return;

    const state = event.state as { wajaychaOverlay?: string | boolean } | null;
    if (state?.wajaychaOverlay === stateId) {
      // La entrada que volvió es la de este overlay: se cerró una hoja hija
      // apilada encima, no esta. La padre sigue abierta.
      return;
    }

    // La entrada ya desapareció del historial: cerrar sin volver a tocarlo.
    ownsHistoryEntry = false;
    dismiss();
  };

  /** La salida que usan la cortina, la tecla Escape y el botón de cerrar. */
  const close = () => {
    releaseHistoryEntry();
    dismiss();
  };

  const focusables = () => Array.from(surface.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);

  /**
   * Trampa de foco. Sin esto el tabulador sale del overlay y sigue recorriendo
   * la pantalla de atrás — que en móvil ya no se ve, porque el overlay la
   * tapa. El usuario queda escribiendo en un formulario invisible.
   */
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      close();
      return;
    }

    if (event.key !== "Tab") return;

    const nodes = focusables();
    if (nodes.length === 0) {
      event.preventDefault();
      return;
    }

    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || active === surface.value)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  onMounted(() => {
    opener = document.activeElement as HTMLElement | null;

    // Sin esto, el dedo arrastra la página de atrás mientras el overlay está
    // abierto: se ve el contenido moviéndose bajo un diálogo que no se mueve.
    document.body.style.overflow = "hidden";

    window.history.pushState({ wajaychaOverlay: stateId }, "");
    ownsHistoryEntry = true;
    window.addEventListener("popstate", onPopState);

    // El foco entra al overlay. Sin esto queda en el control que lo disparó
    // —detrás del overlay— y llegar al formulario obliga a tabular a ciegas
    // por toda la pantalla de atrás.
    surface.value?.focus();
  });

  onUnmounted(() => {
    window.removeEventListener("popstate", onPopState);
    document.body.style.overflow = "";
    // La vista puede desmontar el overlay sin pasar por `close` (al guardar,
    // por ejemplo). La entrada de historial tiene que irse igual, o el próximo
    // «atrás» del usuario no hace nada visible.
    releaseHistoryEntry();
  });

  return { visible, close, onKeydown };
}
