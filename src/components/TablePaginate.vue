<template>
  <!--
    `dvh` y no `vh`: en un navegador móvil `100vh` cuenta la altura CON la barra
    de direcciones retraída, así que `72vh` puede medir más que lo que se ve y
    empujar la paginación abajo del pliegue. `dvh` sigue al viewport real y en
    escritorio vale exactamente lo mismo.
  -->
  <div class="flex flex-col relative h-[72dvh]">
    <!-- Header -->
    <div v-if="$slots.header" class="flex items-center mb-4 md:mb-6 shrink-0">
      <slot name="header"></slot>
    </div>

    <!--
      `overflow-auto`, no solo `overflow-y-auto`. Antes el eje horizontal
      dependía de que el navegador derivara `overflow-x: auto` a partir del
      vertical, que es lo que dice la especificación pero no lo que se lee en el
      código: quien pasara por acá veía "scroll vertical" y no tenía por qué
      saber que el horizontal existía.
    -->
    <div
      class="flex-1 min-h-0 overflow-auto rounded-xl border border-gray-100 dark:border-neutral-700 shadow-sm bg-white dark:bg-neutral-800">

      <template v-if="$slots['custom-display']">
        <slot name="custom-display" :items="data.data" :loading="loading"></slot>
      </template>

      <!--
        `w-full min-w-max` es el arreglo de fondo para un teléfono, y son dos
        reglas que se turnan: cuando el contenido entra, `w-full` la estira para
        ocupar todo; cuando no entra, `min-w-max` le deja su ancho natural y el
        contenedor la scrollea.

        Con `w-full` solo, una tabla de cinco columnas en 360 px se comprimía
        hasta que cada celda tenía más padding que texto. No era ilegible por
        diseño: era ilegible por aritmética.
      -->
      <table v-else class="w-full min-w-max border-collapse text-sm text-left text-gray-500 dark:text-neutral-400">
        <thead class="text-xs text-gray-700 dark:text-neutral-300 uppercase bg-gray-50 dark:bg-neutral-900/50"
          style="position: sticky; top: 0; z-index: 10;">
          <tr>
            <th scope="col" class="px-4 py-3 md:px-6 md:py-4 font-bold" :class="field.class" v-for="(field, index) in columns"
              :key="index">
              {{ field.name }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 dark:divide-neutral-700">
          <template v-if="loading">
            <tr>
              <td :colspan="columns.length" class="text-center p-10 md:p-20">
                <div class="flex flex-col items-center gap-3">
                  <div class="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <span class="text-gray-400 font-medium">Cargando datos...</span>
                </div>
              </td>
            </tr>
          </template>
          <template v-else-if="data.data.length">
            <template v-for="(item, rowIndex) in data.data" :key="rowIndex">
              <tr
                class="bg-white dark:bg-neutral-800 hover:bg-gray-50/50 dark:hover:bg-neutral-700/30 transition-colors">
                <td class="px-4 py-3 md:px-6 md:py-4" v-for="(field, colIndex) in columns" :key="colIndex"
                  :style="[showDetails && field.key === 'details' ? { width: '10px' } : null]" :class="field.class">
                  <template v-if="$slots[`cell(${field.key})`]">
                    <slot :name="`cell(${field.key})`" :row="item" :field="field" :value="item[field.key]"></slot>
                  </template>
                  <template v-else>
                    <template v-if="showDetails && field.key === 'details'">
                      <div class="inline-flex">
                        <v-icon name="bi-chevron-down" fill="currentColor"
                          class="cursor-pointer transition-transform duration-300"
                          :class="{ 'rotate-180': openRow === rowIndex }" @click="toggleAccordion(rowIndex)" />
                      </div>
                    </template>
                    {{ item[field.key] }}
                  </template>
                </td>
              </tr>
              <transition name="fade">
                <tr v-if="openRow === rowIndex" class="bg-gray-50/30 dark:bg-neutral-900/10">
                  <td class="p-0" :colspan="columns.length">
                    <div class="px-4 py-3 md:px-6 md:py-4">
                      <slot name="accordion-content" :row="item"></slot>
                      <template v-if="!$slots['accordion-content']">
                        <table class="w-full text-xs">
                          <tr v-for="(subItem, index) in item.child_transactions" :key="index"
                            class="border-t border-gray-100 dark:border-neutral-700">
                            <td v-for="(field, colIndex) in columns" :key="colIndex" class="px-4 py-2 md:px-6 md:py-3"
                              :class="field.class">
                              <template v-if="$slots[`cell(${field.key})`]">
                                <slot :name="`cell(${field.key})`" :row="subItem" :field="field"
                                  :value="subItem[field.key]"></slot>
                              </template>
                              <template v-else>{{ subItem[field.key] }}</template>
                            </td>
                          </tr>
                        </table>
                      </template>
                    </div>
                  </td>
                </tr>
              </transition>
            </template>
          </template>
          <template v-else>
            <tr>
              <td :colspan="columns.length" class="text-center p-10 md:p-20 text-gray-400">
                <v-icon name="hi-database" scale="2" class="mb-2 opacity-20" />
                <p>No hay datos disponibles.</p>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!--
      Paginación + Refresh.

      En columna hasta md y en fila desde ahí. Con `justify-between` sobre una
      sola fila, el bloque de páginas quedaba compitiendo por 360 px contra el
      contador y ganaba la superposición.
    -->
    <nav
      class="card flex flex-col gap-3 md:flex-row md:items-center md:justify-between p-3 md:p-4 w-full mt-3 md:mt-4 shrink-0"
      aria-label="Table navigation" v-if="data.total > 0 || loading">
      <div class="flex items-center gap-3 md:gap-4">
        <button
          class="p-2.5 rounded-xl bg-gray-50 dark:bg-neutral-900 text-gray-500 hover:text-primary hover:bg-primary/10 transition-all border border-gray-100 dark:border-neutral-700"
          @click="refresh()" :disabled="loading" title="Refrescar datos">
          <v-icon :class="{ 'animate-spin': loading }" name="hi-refresh" />
        </button>
        <span class="text-sm font-medium text-gray-500 dark:text-neutral-400">
          Mostrando <span class="text-gray-900 dark:text-neutral-100 font-bold">{{ data.from }}-{{ data.to }}</span> de
          <span class="text-gray-900 dark:text-neutral-100 font-bold">{{ data.total }}</span>
        </span>
      </div>

      <ul class="inline-flex items-center justify-center gap-1.5 h-10">
        <button class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-700 disabled:opacity-30 transition-colors"
          @click.prevent="changePage(1)" :disabled="data.current_page === 1">
          <v-icon name="md-skipprevious-sharp" />
        </button>
        <button class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-700 disabled:opacity-30 transition-colors"
          :disabled="data.current_page === 1" @click.prevent="changePage(data.current_page - 1)">
          <v-icon name="hi-chevron-left" />
        </button>

        <!--
          La lista numerada llega a quince botones de 36 px: 540 px de fila en
          una pantalla de 360. Se esconde por CSS y no con `v-if` a propósito —
          jsdom no evalúa media queries, así que un `v-if` por breakpoint dejaría
          los botones fuera del DOM y las cuatro aserciones que ya existen sobre
          qué páginas se ofrecen dejarían de medir algo.
        -->
        <li v-for="(item, index) in paginationPages" :key="index" class="hidden md:block">
          <template v-if="item === '...'">
            <span class="px-3 text-gray-400">...</span>
          </template>
          <button v-else @click.prevent="changePage(Number(item))" :class="[
            item === data.current_page
              ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-105'
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-neutral-700',
            'flex items-center justify-center w-9 h-9 rounded-xl font-bold text-sm transition-all'
          ]">
            {{ item }}
          </button>
        </li>

        <!--
          Lo que ve el teléfono en su lugar: dónde está parado, sin ofrecer un
          salto que no entra. Las cuatro flechas siguen alcanzando cualquier
          página, incluidas la primera y la última.
        -->
        <li class="md:hidden px-3 text-sm font-bold text-gray-900 dark:text-neutral-100 whitespace-nowrap">
          {{ data.current_page }} / {{ data.last_page }}
        </li>

        <button class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-700 disabled:opacity-30 transition-colors"
          :disabled="data.current_page === data.last_page" @click.prevent="changePage(data.current_page + 1)">
          <v-icon name="hi-chevron-right" />
        </button>
        <button class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-700 disabled:opacity-30 transition-colors"
          @click.prevent="changePage(data.last_page)" :disabled="data.current_page === data.last_page">
          <v-icon name="md-skipnext-sharp" />
        </button>
      </ul>
    </nav>
  </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { ref, onMounted, } from "vue";

export interface Field {
  key: string;
  name: string;
  class?: string;
}

interface Data {
  current_page: number;
  /*
   * Deuda consciente, no descuido. Esta tabla es generica: no conoce el dominio
   * de lo que pinta y lee cada celda por `field.key`. Tiparla de verdad es
   * hacerla un SFC generico (`<script setup generic="T">`) para que la fila se
   * infiera del `fetchData` de cada vista — un refactor que toca las cuatro
   * vistas que la usan y no entra en una limpieza de lint.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  total: number;
  per_page: number;
  last_page: number;
  from: number;
  to: number;
}

const props = defineProps({
  fields: {
    type: Array as () => Field[],
    required: true,
  },
  fetchData: {
    type: Function,
    required: true,
  },
  showDetails: {
    type: Boolean,
    required: false,
    default: false
  },
});

const data = ref<Data>({
  from: 1,
  to: 0,
  current_page: 1,
  data: [],
  total: 0,
  per_page: 10,
  last_page: 1,
});

const loading = ref(false);

const loadData = async (page = 1, per_page = 10) => {
  loading.value = true;
  try {
    const response = await props.fetchData({ page, per_page });
    data.value = response;
  } catch (error) {
    console.error("Error al cargar datos", error);
  }
  loading.value = false;
};

const openRow = ref<number | null>(null);

const toggleAccordion = (index: number) => {
  openRow.value = openRow.value === index ? null : index;
};

const paginationPages = computed(() => {
  const pages = [];
  const total = data.value.last_page;
  const current = data.value.current_page;

  if (total <= 15) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    for (let i = 1; i <= 5; i++) pages.push(i);

    if (current > 5 && current < total - 4) {
      pages.push('...');
      pages.push(current);
      pages.push('...');
    } else if (current >= total - 4) {
      pages.push('...');
    } else if (current <= 6) {
      pages.push('...');
    }

    // Últimos 5
    for (let i = total - 4; i <= total; i++) pages.push(i);
  }

  // Elimina duplicados (por si el current está dentro de los primeros/últimos 5)
  return [...new Set(pages)];
});


onMounted(() => {
  loadData();
});

/**
 * The columns this table renders, derived rather than assembled in place.
 *
 * This used to `unshift` and `splice` the `fields` prop, which changed the caller's own
 * array without telling it. Deriving is also simpler: any stale `details` entry is
 * dropped and one is prepended when it is wanted, so the result depends only on the
 * current props and not on the order the toggle happened to be flipped in.
 */
const columns = computed<Field[]>(() => {
  const withoutDetails = props.fields.filter((field) => field.key !== 'details');

  return props.showDetails
    ? [{ key: 'details', name: '' }, ...withoutDetails]
    : withoutDetails;
});


const refresh = () => {
  loadData(data.value.current_page, data.value.per_page);
};

defineExpose({ refresh });

const changePage = (page: number) => {
  if (!loading.value) {
    loadData(page, data.value.per_page);
  }
};
</script>
<style>
thead tr :first-child {
  border-top-left-radius: 10px;
  border-bottom-left-radius: 10px;
}

thead tr :last-child {
  border-top-right-radius: 10px;
  border-bottom-right-radius: 10px;
}
</style>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
