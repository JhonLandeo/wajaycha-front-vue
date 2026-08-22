<template>
  <!--
    Tres opciones excluyentes, así que radios de verdad y no tres `<button>`.
    Un `role="radio"` a mano obliga a implementar las flechas del teclado y el
    tabindex móvil; los radios nativos lo traen puesto.

    El radio se estira ENCIMA de su etiqueta con `opacity-0` en vez de esconderse
    con `sr-only`. Con `sr-only` el input queda de 1px en un rincón: sigue siendo
    enfocable y un lector de pantalla lo anuncia bien, pero el click real lo
    recibe la etiqueta, y cualquier cosa que apunte al input —una herramienta de
    automatización, un lector de pantalla con puntero táctil— apunta a un objetivo
    de 1px. Así el objetivo clickeable y el elemento accesible son el mismo.

    `flex-wrap` en vez de dos variantes del componente: en el riel angosto de
    64px los tres botones no entran en fila y se apilan solos.
  -->
  <fieldset class="border-0 p-0 m-0 min-w-0">
    <legend class="sr-only">Tema de la aplicación</legend>
    <div class="flex flex-wrap justify-center gap-1">
      <div v-for="option in OPTIONS" :key="option.value" class="relative">
        <input :id="`theme-${option.value}`" type="radio" name="theme"
          class="peer absolute inset-0 z-10 w-full h-full m-0 opacity-0 cursor-pointer"
          :value="option.value" :checked="preference === option.value"
          @change="setPreference(option.value)" />
        <label :for="`theme-${option.value}`"
          class="flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer transition-colors motion-reduce:transition-none text-gray-500 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800 peer-checked:bg-primaryDeep peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primaryDeep">
          <v-icon :name="option.icon" scale="1.1" />
          <span class="sr-only">{{ option.label }}</span>
        </label>
      </div>
    </div>
  </fieldset>
</template>

<script lang="ts" setup>
import { storeToRefs } from 'pinia';
import { useThemeStore } from '@/stores/theme';
import type { ThemePreference } from '@/stores/theme';

const store = useThemeStore();
const { preference } = storeToRefs(store);
const { setPreference } = store;

/**
 * `Sistema` es una elección más, no la ausencia de una: significa "seguí al
 * sistema operativo, y si cambia a la noche cambiá conmigo". Por eso son tres
 * opciones y no un interruptor de dos.
 */
const OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string; icon: string }> = [
  { value: 'light', label: 'Tema claro', icon: 'hi-sun' },
  { value: 'dark', label: 'Tema oscuro', icon: 'hi-moon' },
  { value: 'system', label: 'Seguir al sistema', icon: 'hi-desktop-computer' },
];
</script>
