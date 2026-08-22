<template>
  <!--
    Este `<div>` venia con `aria-hidden="true"` fijo. Es la marca de Flowbite,
    que lo alterna con su propio JavaScript; aca la visibilidad la resuelve
    `v-if`, asi que el atributo nunca se sacaba. Resultado: el modal ENTERO
    quedaba fuera del arbol de accesibilidad. Seis pantallas usan este
    componente —categorias, movimientos, pareto, reglas, importaciones— y en
    las seis un lector de pantalla anunciaba exactamente nada mientras el foco
    seguia paseando por el formulario de atras.
  -->
  <div
    class="fixed top-0 left-0 right-0 z-50 items-center justify-center w-full p-4 overflow-x-hidden overflow-y-auto md:inset-0 h-[calc(100%-1rem)] max-h-full bg-gray-500 bg-opacity-50 backdrop-blur-sm"
    v-if="modal" @keydown.esc="closeModal">
    <div ref="dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1"
      class="relative w-full max-w-2xl max-h-full m-auto outline-none"
      :class="{ 'max-w-screen-sm': size == 'sm', 'max-w-screen-md': size == 'md', 'max-w-screen-lg': size == 'lg', 'max-w-screen-xl': size == 'xl', 'max-w-screen-2xl': size == 'xlg' }">
      <!-- Modal content -->
      <form class="card relative shadow-xl">
        <!-- Modal header -->
        <div class="flex items-start justify-between p-4 border-b rounded-t ">
          <h3 :id="titleId" class="text-xl font-semibold text-gray-900 dark:text-neutral-100">
            {{ title }}
          </h3>
          <button type="button"
            class="text-gray-500 dark:text-neutral-400 bg-transparent hover:bg-gray-200 dark:hover:bg-neutral-700 hover:text-gray-900 dark:hover:text-neutral-100 rounded-lg text-sm w-8 h-8 ms-auto inline-flex justify-center items-center"
            @click="closeModal">
            <svg class="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
              <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" />
            </svg>
            <span class="sr-only">Cerrar</span>
          </button>
        </div>
        <!-- Modal body -->
        <div class="p-6 relative min-h-[150px]">
          <div v-if="loading"
            class="absolute inset-0 z-10 flex items-center justify-center bg-white/80 dark:bg-neutral-800/80 rounded-b-lg">
            <div class="flex flex-col items-center">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-700"></div>
              <p class="mt-3 text-sm font-medium text-gray-600 dark:text-neutral-300">Cargando datos...</p>
            </div>
          </div>
          <slot name="body"></slot>
        </div>
        <!-- Modal footer -->
        <div class="flex items-center p-6 space-x-3 rtl:space-x-reverse border-t border-gray-200 dark:border-neutral-700 rounded-b"
          v-if="!hideFooter">
          <button @click.prevent="$emit('ok')" type="submit" :disabled="loading"
            class="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center disabled:opacity-50">
            <slot name="ok"></slot> Guardar
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { onMounted, ref, useId } from "vue";

const modal = ref(true);

/**
 * `useId` y no una cadena fija: dos modales montados a la vez compartirian el
 * id y el `aria-labelledby` del segundo apuntaria al titulo del primero.
 */
const titleId = useId();

const dialog = ref<HTMLElement | null>(null);

/**
 * El foco entra al dialogo al abrirlo. Sin esto queda en el boton que lo
 * disparo —detras del modal— y para llegar al formulario hay que tabular a
 * ciegas por toda la pantalla de atras.
 *
 * Falta la trampa de foco y devolver el foco al cerrar: el fondo sigue siendo
 * tabulable. Es el siguiente paso, no este.
 */
onMounted(() => {
    dialog.value?.focus();
});
const emit = defineEmits(["close", "ok"]);
defineProps({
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
const closeModal = () => {
  modal.value = false;
  emit("close");
};
</script>