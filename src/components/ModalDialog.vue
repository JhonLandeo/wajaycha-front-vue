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
      class="fixed inset-0 z-sheet flex bg-surface-raised0/50 sm:items-center sm:justify-center sm:p-4 sm:backdrop-blur-sm"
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
        class="relative flex h-dvh w-full flex-col overflow-hidden bg-surface outline-none border-line-soft sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:shadow-xl"
        :class="sizeClass">
        <!--
          `@submit.prevent` y no sólo `@click.prevent` en el botón: en móvil la
          tecla de acción del teclado («Ir», «Listo») envía el formulario. Sin
          manejador, el navegador hacía un GET a la propia URL y recargaba la
          aplicación con todo lo escrito adentro.
        -->
        <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="emit('ok')">
          <div
            class="flex flex-shrink-0 items-start justify-between gap-3 border-b border-line p-4">
            <h3 :id="titleId" class="text-xl font-semibold text-ink">
              {{ title }}
            </h3>
            <!-- 44px: el mínimo táctil de WCAG 2.2. Antes eran 32. -->
            <button
              type="button"
              class="-me-2 inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-transparent text-ink-muted hover:bg-surface-hover hover:text-ink"
              @click="closeModal">
              <svg class="h-3 w-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" />
              </svg>
              <span class="sr-only">Cerrar</span>
            </button>
          </div>

          <!-- Sólo el cuerpo hace scroll; encabezado y pie quedan siempre a la vista. -->
          <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              v-if="loading"
              class="absolute inset-0 z-raised flex items-center justify-center bg-surface/80">
              <div class="flex flex-col items-center">
                <div class="h-12 w-12 animate-spin rounded-full border-b-2 border-action-solid"></div>
                <p class="mt-3 text-sm font-medium text-ink-soft">Cargando datos...</p>
              </div>
            </div>
            <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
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
            class="relative z-raised flex flex-shrink-0 items-center border-t border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6">
            <slot name="footer">
              <Button type="submit" :disabled="loading" class="sm:w-auto">
                <slot name="ok"></slot> Guardar
              </Button>
            </slot>
          </div>
        </form>
      </div>
    </div>
  </teleport>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import Button from "@/components/Button.vue";
import { useDismissableOverlay } from "@/composables/useDismissableOverlay";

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

/**
 * Foco atrapado, salida por el botón «atrás» del sistema y fondo congelado.
 * Compartido con `BaseBottomSheet`: son las mismas tres piezas y cada una se
 * rompe en silencio si se la reescribe a mano.
 */
const { visible: modal, close: closeModal, onKeydown } = useDismissableOverlay({
  surface: dialog,
  id: titleId,
  onDismiss: () => emit("close"),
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
</script>
