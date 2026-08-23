<template>
  <!--
    `teleport`: el diálogo se monta al final de `<body>`, no donde lo escribió
    la vista. Un ancestro con `transform`, `filter` o `contain` crea un bloque
    contenedor nuevo y `position: fixed` deja de medirse contra la ventana — el
    modal queda recortado dentro de la tarjeta que lo abrió. `BaseDrawer` ya lo
    hace por el mismo motivo.
  -->
  <teleport to="body">
    <div
      v-if="modal"
      class="fixed inset-0 z-50 flex bg-gray-500/50 sm:items-center sm:justify-center sm:p-4 sm:backdrop-blur-sm"
      @click.self="closeModal"
      @keydown="onKeydown">
      <!--
        Móvil: pantalla completa. Una tarjeta flotante con márgenes deja el
        formulario aplastado entre la cortina y el teclado virtual, que se come
        cerca de la mitad del alto. Desde `sm` vuelve a ser tarjeta centrada.

        `100dvh` y no `100vh`: en Safari iOS `vh` mide la ventana SIN la barra
        de direcciones, así que el pie del diálogo —donde está «Guardar»— queda
        por debajo del borde visible hasta que el usuario hace scroll.
      -->
      <div
        ref="dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        class="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white outline-none border-gray-100 dark:border-neutral-700 dark:bg-neutral-800 sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:shadow-xl"
        :class="sizeClass">
        <!--
          `@submit.prevent` y no sólo `@click.prevent` en el botón: en móvil la
          tecla de acción del teclado («Ir», «Listo») envía el formulario. Sin
          manejador, el navegador hacía un GET a la propia URL y recargaba la
          aplicación con todo lo escrito adentro.
        -->
        <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="emit('ok')">
          <div
            class="flex flex-shrink-0 items-start justify-between gap-3 border-b border-gray-200 p-4 dark:border-neutral-700">
            <h3 :id="titleId" class="text-xl font-semibold text-gray-900 dark:text-neutral-100">
              {{ title }}
            </h3>
            <!-- 44px: el mínimo táctil de WCAG 2.2. Antes eran 32. -->
            <button
              type="button"
              class="-me-2 inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-transparent text-gray-500 hover:bg-gray-200 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-100"
              @click="closeModal">
              <svg class="h-3 w-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" />
              </svg>
              <span class="sr-only">Cerrar</span>
            </button>
          </div>

          <!-- Sólo el cuerpo hace scroll; encabezado y pie quedan siempre a la vista. -->
          <div class="relative min-h-0 flex-1">
            <div
              v-if="loading"
              class="absolute inset-0 z-10 flex items-center justify-center bg-white/80 dark:bg-neutral-800/80">
              <div class="flex flex-col items-center">
                <div class="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-700"></div>
                <p class="mt-3 text-sm font-medium text-gray-600 dark:text-neutral-300">Cargando datos...</p>
              </div>
            </div>
            <div class="h-full overflow-y-auto p-6">
              <slot name="body"></slot>
            </div>
          </div>

          <!--
            `env(safe-area-inset-bottom)`: en un iPhone sin botón físico, la
            barra de gestos se dibuja ENCIMA de la página. Sin este relleno el
            botón «Guardar» queda debajo de ella y el dedo activa el gesto del
            sistema en vez del botón.
          -->
          <div
            v-if="!hideFooter"
            class="flex flex-shrink-0 items-center border-t border-gray-200 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:border-neutral-700 sm:p-6">
            <button
              type="submit"
              :disabled="loading"
              class="min-h-[44px] w-full rounded-lg bg-blue-700 px-5 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 sm:w-auto">
              <slot name="ok"></slot> Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  </teleport>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, useId } from "vue";

const modal = ref(true);

/**
 * `useId` y no una cadena fija: dos modales montados a la vez compartirían el
 * id y el `aria-labelledby` del segundo apuntaría al título del primero.
 */
const titleId = useId();

const dialog = ref<HTMLElement | null>(null);

const emit = defineEmits(["close", "ok"]);

const props = defineProps({
  title: {
    type: String,
    default: "Modal",
  },
  size: {
    type: String,
    default: "sm",
  },
  hideFooter: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

const SIZES: Record<string, string> = {
  sm: "max-w-screen-sm",
  md: "max-w-screen-md",
  lg: "max-w-screen-lg",
  xl: "max-w-screen-xl",
  xlg: "max-w-screen-2xl",
};

/**
 * Una sola clase y no un objeto con cinco condiciones junto a un `max-w-2xl`
 * de base: ahí quedaban dos anchos aplicados a la vez y cuál ganaba dependía
 * del orden en que Tailwind emitiera las reglas, no de la prop.
 */
const sizeClass = computed(() => SIZES[props.size] ?? "max-w-2xl");

/** El elemento que abrió el modal, para devolverle el foco al cerrar. */
let opener: HTMLElement | null = null;

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const focusables = () => Array.from(dialog.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);

/**
 * Trampa de foco. Sin esto el tabulador sale del diálogo y sigue recorriendo
 * la pantalla de atrás — que en móvil ya no se ve, porque el modal la tapa
 * entera. El usuario queda escribiendo en un formulario invisible.
 */
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    closeModal();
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

  if (event.shiftKey && (active === first || active === dialog.value)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};

/**
 * Una entrada de historial propia. El botón «atrás» de Android y el gesto de
 * deslizar desde el borde en iOS disparan el MISMO evento: `popstate`. Sin
 * esta entrada, ese gesto —la forma más común de cerrar algo en móvil—
 * abandonaba la pantalla y se llevaba puesto lo que el usuario estaba
 * escribiendo.
 *
 * La URL no cambia, así que `vue-router` resuelve la misma ruta y no navega.
 */
let ownsHistoryEntry = false;

const releaseHistoryEntry = () => {
  if (!ownsHistoryEntry) return;
  ownsHistoryEntry = false;
  window.history.back();
};

/**
 * Idempotente a propósito: `history.back()` dispara `popstate` de forma
 * asíncrona, y para entonces el modal ya se cerró por el camino normal.
 */
const dismiss = () => {
  if (!modal.value) return;
  modal.value = false;
  document.body.style.overflow = "";
  opener?.focus?.();
  emit("close");
};

const onPopState = () => {
  // La entrada ya desapareció del historial: cerrar sin volver a tocarlo.
  ownsHistoryEntry = false;
  dismiss();
};

const closeModal = () => {
  releaseHistoryEntry();
  dismiss();
};

onMounted(() => {
  opener = document.activeElement as HTMLElement | null;

  // Sin esto, el dedo arrastra la página de atrás mientras el modal está
  // abierto: se ve el contenido moviéndose bajo un diálogo que no se mueve.
  document.body.style.overflow = "hidden";

  window.history.pushState({ wajaychaModal: titleId }, "");
  ownsHistoryEntry = true;
  window.addEventListener("popstate", onPopState);

  /**
   * El foco entra al diálogo al abrirlo. Sin esto queda en el botón que lo
   * disparó —detrás del modal— y para llegar al formulario hay que tabular a
   * ciegas por toda la pantalla de atrás.
   */
  dialog.value?.focus();
});

onUnmounted(() => {
  window.removeEventListener("popstate", onPopState);
  document.body.style.overflow = "";
  // La vista puede desmontar el modal sin pasar por `closeModal` (al guardar,
  // por ejemplo). La entrada de historial tiene que irse igual, o el próximo
  // «atrás» del usuario no hace nada visible.
  releaseHistoryEntry();
});
</script>
