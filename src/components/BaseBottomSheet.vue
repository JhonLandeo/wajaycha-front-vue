<template>
  <teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex items-end justify-center bg-gray-500/50 sm:items-center sm:p-4 sm:backdrop-blur-sm"
      @click.self="close"
      @keydown="onKeydown">
      <!--
        Anclada abajo y no centrada: en un teléfono el pulgar llega al tercio
        inferior de la pantalla y no al medio. Desde `sm` deja de tener sentido
        —hay puntero, no pulgar— y vuelve a ser una tarjeta centrada.

        `85dvh` deja ver una franja de la pantalla de atrás. Eso es lo que
        distingue una hoja de un modal a pantalla completa: el usuario no
        perdió el contexto, sólo lo tiene tapado a medias.
      -->
      <div
        ref="surface"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        class="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border-gray-100 bg-white outline-none dark:border-neutral-700 dark:bg-neutral-800 sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:shadow-xl"
        :class="sizeClass">
        <!-- Asa: no se arrastra, dice que esto sube desde abajo y se puede bajar. -->
        <div class="flex justify-center pt-3 sm:hidden" aria-hidden="true">
          <div class="h-1 w-10 rounded-full bg-gray-300 dark:bg-neutral-600"></div>
        </div>

        <div class="flex flex-shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-4">
          <div class="min-w-0">
            <h2 :id="titleId" class="text-lg font-semibold text-gray-900 dark:text-neutral-100">
              {{ title }}
            </h2>
            <p v-if="description" class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
              {{ description }}
            </p>
          </div>
          <button
            type="button"
            class="-me-2 inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-100"
            @click="close">
            <svg class="h-3 w-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
              <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" />
            </svg>
            <span class="sr-only">Cerrar</span>
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
          <slot></slot>
        </div>

        <!--
          `env(safe-area-inset-bottom)`: en un iPhone sin botón físico la barra
          de gestos se dibuja ENCIMA de la página. Sin este relleno la acción
          principal queda debajo y el dedo dispara el gesto del sistema.
        -->
        <div
          v-if="$slots.actions"
          class="flex flex-shrink-0 flex-col gap-2 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
          <slot name="actions"></slot>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import { useDismissableOverlay } from "@/composables/useDismissableOverlay";

const titleId = useId();
const surface = ref<HTMLElement | null>(null);

const emit = defineEmits(["close"]);

const props = withDefaults(defineProps<{
  title: string;
  /** Una línea bajo el título. Para el porqué, no para instrucciones largas. */
  description?: string;
  /** Ancho máximo en escritorio. En móvil siempre ocupa el ancho completo. */
  size?: "md" | "lg" | "xl";
}>(), { size: "md" });

const sizeClass = computed(() => ({
  md: "sm:max-w-md",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl"
}[props.size]));

const { visible, close, onKeydown } = useDismissableOverlay({
  surface,
  id: titleId,
  onDismiss: () => emit("close"),
});
</script>
