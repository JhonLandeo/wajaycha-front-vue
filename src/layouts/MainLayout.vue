<template>
  <div class="min-h-screen bg-gray-50 dark:bg-neutral-900">
    <SideBar
      :is-drawer-open="isDrawerOpen"
      @update-expanded="isRailExpanded = $event"
      @close="isDrawerOpen = false"
    />

    <!--
      Cortina. Solo existe mientras el cajón está abierto y solo hasta md,
      porque desde ahí el sidebar convive con el contenido en vez de taparlo.
      `aria-hidden` porque no aporta nada a un lector de pantalla: cerrar ya
      está disponible en el botón del cajón.
    -->
    <div
      v-if="isDrawerOpen"
      class="fixed inset-0 z-30 bg-black/50 md:hidden"
      aria-hidden="true"
      @click="isDrawerOpen = false"
    ></div>

    <!--
      El margen es lo que hacía inusable esto en un teléfono: `ml-16`/`ml-64`
      sin breakpoint se comían entre 64 y 256 px de una pantalla de 360. Ahora
      el desplazamiento arranca en md, que es donde el riel realmente ocupa
      lugar.
    -->
    <main :class="[
      'flex flex-col min-h-screen min-w-0 transition-all duration-300',
      isRailExpanded ? 'md:ml-64' : 'md:ml-16'
    ]">
      <!--
        Esta es la barra superior. El fondo y el borde viven acá y no en
        `AppBreadcrumbs`: ahí adentro el `<nav>` es un item flex y se encoge a su
        contenido, así que su propio `bg-white` con `border-b` se veía como una
        cajita flotante del ancho de "Inicio" en vez de una barra.

        `py-1` y no más: los enlaces de adentro ya traen `py-2.5` propio, que
        es lo que les da el área tocable. Sumarle padding acá sólo engorda la
        barra sin agrandar nada de lo que se toca.
      -->
      <div class="flex items-center gap-2 px-4 md:px-6 py-1 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800">
        <button
          type="button"
          class="md:hidden p-2 -ml-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors focus:ring-2 focus:ring-primary"
          aria-label="Abrir menú"
          aria-controls="app-sidebar"
          :aria-expanded="isDrawerOpen"
          @click="isDrawerOpen = true"
        >
          <v-icon name="hi-menu" />
        </button>
        <AppBreadcrumbs />
      </div>

      <!--
        Antes acá había `overflow-hidden`, que en una pantalla angosta no
        contiene el contenido ancho: lo RECORTA, sin barra de scroll y sin
        forma de llegar a lo que quedó afuera. `min-w-0` deja que el hijo se
        encoja en vez de desbordar, y lo que siga siendo ancho —la tabla— se
        arregla en su propio componente, donde puede ofrecer scroll horizontal.
      -->
      <div class="flex-1 min-w-0">
        <slot name="main"></slot>
      </div>
    </main>
  </div>
</template>

<script lang="ts" setup>
import SideBar from "@/components/SideBar.vue";
import AppBreadcrumbs from "@/components/AppBreadcrumbs.vue";

import { onUnmounted, ref, watch } from "vue";

/** Ancho del riel en escritorio. Lo decide el hover dentro de `SideBar`. */
const isRailExpanded = ref(false);

/** Cajón de navegación en móvil. Lo abre el botón de acá, lo cierran varios. */
const isDrawerOpen = ref(false);

/**
 * Mismo patrón que `BaseDrawer`: sin esto el fondo sigue scrolleando detrás
 * del cajón abierto, que en un teléfono se siente como si la pantalla se
 * hubiera partido en dos.
 */
watch(isDrawerOpen, (isOpen) => {
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

/**
 * Desmontar con el cajón abierto —cerrar sesión, por ejemplo— dejaría el
 * `overflow: hidden` puesto en un `body` que ya nadie va a limpiar, y la
 * aplicación entera queda sin scroll hasta recargar.
 */
onUnmounted(() => {
  document.body.style.overflow = '';
});
</script>
