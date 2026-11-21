<template>
  <div class="flex-shrink-0 mb-4">
    <Card size="lg" padding="md">
      <div class="flex flex-col md:flex-row md:flex-wrap md:items-center gap-4">
        <div class="flex flex-1 items-center gap-3 min-w-0">
          <!-- Search Bar (Always visible) -->
          <div class="relative flex-1 max-w-md">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3">
              <v-icon name="hi-search" class="text-ink-faint" />
            </span>
            <input v-model="filter.search" type="text" placeholder="Buscar transacción..."
              class="form-input !pl-12 w-full bg-surface-raised border-transparent rounded-2xl h-10 text-sm focus:bg-surface" />
          </div>

          <!--
            Este botón se queda siempre: el inline solo muestra periodo,
            tipo y categoría, pero el drawer todavía guarda monto y switches.
          -->
          <IconButton
            icon="hi-adjustments"
            :label="showFilters ? 'Ocultar filtros' : 'Mostrar filtros'"
            variant="outline"
            :selected="showFilters"
            :expanded="showFilters"
            @click="showFilters = !showFilters" />
        </div>

        <!--
          Solo lo más relevante va en la fila: periodo, tipo y categoría.
          Monto y los switches siguen en el drawer, que conserva el set
          completo. `compact` los deja a la altura de los botones.
        -->
        <div v-if="filtersInline" :class="inlineFilterContainerClass" class="shrink-0">
          <BaseDynamicFilter
            :model-value="filter"
            :config="inlineFilterConfig"
            :grid-class="transactionFilterGridClass"
            compact />
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <Button @click="emit('create')">
            <template #leading>
              <v-icon name="hi-plus" />
            </template>
            Nueva
          </Button>
        </div>
      </div>
    </Card>

    <!-- Sliding Filter Drawer -->
    <BaseDrawer v-model="showFilters" title="Filtros de transacciones">
      <BaseDynamicFilter :model-value="filter" :config="drawerFilterConfig">
        <template #footer>
          <div class="mt-8 pt-8 border-t border-line-soft flex flex-wrap items-center gap-6">
            <BaseSwitch v-model="filter.recurring" label="Recurrentes" />
            <div class="h-4 w-px bg-line hidden sm:block"></div>
            <div class="flex items-center gap-6">
              <BaseSwitch v-model="filter.weekend" label="Fin de semana" />
              <BaseSwitch v-model="filter.workday" label="Días laborables" />
            </div>
          </div>
        </template>
      </BaseDynamicFilter>
    </BaseDrawer>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from "vue";
import BaseDrawer from "@/components/BaseDrawer.vue";
import BaseDynamicFilter from "@/components/BaseDynamicFilter.vue";
import type { FilterItem } from "@/components/BaseDynamicFilter.vue";
import BaseSwitch from "@/components/BaseSwitch.vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";
import { useInlineFilters } from "@/composables/useInlineFilters";
import type { ICategory } from "@/interfaces/ICategory";
import type { IFilterDashboard } from "@/interfaces/ITransaction";

const filter = defineModel<IFilterDashboard>("filter", { required: true });

const props = defineProps<{
  categories: ICategory[];
}>();

const emit = defineEmits<{
  create: [];
}>();

const showFilters = ref(false);

const allFilters = computed<FilterItem[]>(() => [
  {
    key: "filterDate",
    label: "Periodo",
    type: "month-picker",
    props: {
      placeholder: "Seleccionar mes",
    },
  },
  {
    key: "type",
    label: "Tipo",
    type: "v-select",
    options: [
      { id: null, name: "Todos los tipos" },
      { id: "expense", name: "Gasto" },
      { id: "income", name: "Ingreso" },
    ],
    props: {
      clearable: false,
      placeholder: "Todos los tipos",
    },
  },
  {
    key: "category",
    label: "Categoría",
    type: "v-select",
    options: [
      { id: null, name: "Todas las categorías" },
      { id: "without_category", name: "Sin categorías" },
      ...props.categories,
    ],
    props: {
      clearable: false,
      placeholder: "Todas las categorías",
    },
  },
  {
    key: "amount",
    label: "Monto mínimo",
    type: "money",
    props: {
      masked: false,
      thousands: ",",
      decimal: ".",
      precision: 2,
    },
  },
]);

/** Los tres filtros que más se usan y por eso se quedan a la vista. */
const INLINE_FILTER_KEYS = ["filterDate", "type", "category"];

const inlineFilterConfig = computed<FilterItem[]>(() =>
  allFilters.value.filter((item) => INLINE_FILTER_KEYS.includes(item.key))
);

/** El drawer conserva el set completo, apilado a ancho completo. */
const drawerFilterConfig = computed<FilterItem[]>(() =>
  allFilters.value.map((item) => ({ ...item, colSpan: "col-span-12" }))
);

// Tres filtros + buscador + botón "Nueva": a 1024 el buscador quedaría
// demasiado angosto, así que la fila se arma recién desde 1152.
const { filtersInline, inlineFilterContainerClass } = useInlineFilters(inlineFilterConfig, {
  two: 1024,
  three: 1152,
});

// Categoría necesita más ancho que periodo y tipo para que "Todas las
// categorías" no se parta en dos líneas.
const transactionFilterGridClass = "grid grid-cols-[1fr_1fr_1.5fr]";

watch(filtersInline, (isInline) => {
  // Si la ventana creció mientras el drawer estaba abierto, no dejarlo tapando
  // filtros que ya se ven en la página.
  if (isInline) {
    showFilters.value = false;
  }
});
</script>
