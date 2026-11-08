<template>
  <div class="h-full bg-gray-50/50 dark:bg-neutral-900/50 p-4 md:p-6 overflow-hidden flex flex-col gap-4">
    <!-- Header Section -->
    <div class="flex-shrink-0 mb-4">
      <div class="card-lg p-4">
        <div class="flex flex-col md:flex-row md:flex-wrap md:items-center gap-4">
          <div class="flex flex-1 items-center gap-3 min-w-0">
            <!-- Search Bar (Always visible) -->
            <div class="relative flex-1 max-w-md">
              <span class="absolute inset-y-0 left-0 flex items-center pl-3">
                <v-icon name="hi-search" class="text-gray-400" />
              </span>
              <input v-model="filterDashboard.search" type="text" placeholder="Buscar transacción..."
                class="form-input !pl-12 w-full bg-gray-50 dark:bg-neutral-900 border-transparent rounded-2xl h-10 text-sm focus:bg-white" />
            </div>

            <!--
              Este botón se queda siempre: el inline solo muestra periodo,
              tipo y categoría, pero el drawer todavía guarda monto y switches.
            -->
            <button @click="showFilters = !showFilters"
              :class="[showFilters ? 'bg-primary text-white border-primary shadow-primary/20' : 'bg-white dark:bg-neutral-800 text-gray-500 border-gray-100 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700/50']"
              class="flex items-center justify-center w-10 h-10 rounded-2xl transition-all border shadow-sm active:scale-95 group"
              :aria-expanded="showFilters"
              title="Filtros" aria-label="Mostrar filtros">
              <v-icon name="hi-adjustments" :class="{ 'scale-110': showFilters }" class="transition-transform" />
            </button>
          </div>

          <!--
            Solo lo más relevante va en la fila: periodo, tipo y categoría.
            Monto y los switches siguen en el drawer, que conserva el set
            completo. `compact` los deja a la altura de los botones.
          -->
          <div v-if="filtersInline" :class="inlineFilterContainerClass" class="shrink-0">
            <BaseDynamicFilter
              v-model="filterDashboard"
              :config="inlineFilterConfig"
              :grid-class="transactionFilterGridClass"
              compact />
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button @click="openCreateModal"
              class="btn-primary flex items-center gap-2 px-6 h-10 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 active:scale-95 transition-all text-sm font-bold">
              <v-icon name="hi-plus" />
              <span>Nueva</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Sliding Filter Drawer -->
      <BaseDrawer v-model="showFilters" title="Filtros de transacciones">
        <BaseDynamicFilter v-model="filterDashboard" :config="drawerFilterConfig">
          <template #footer>
            <div class="mt-8 pt-8 border-t border-gray-50 dark:border-neutral-700/50 flex flex-wrap items-center gap-6">
              <BaseSwitch v-model="filterDashboard.recurring" label="Recurrentes" />
              <div class="h-4 w-px bg-gray-200 dark:bg-neutral-700 hidden sm:block"></div>
              <div class="flex items-center gap-6">
                <BaseSwitch v-model="filterDashboard.weekend" label="Fin de semana" />
                <BaseSwitch v-model="filterDashboard.workday" label="Días laborables" />
              </div>
            </div>
          </template>
        </BaseDynamicFilter>
      </BaseDrawer>
    </div>

    <div class="flex-1 min-h-0">
      <Table class="h-full" :fields="fields" :fetch-data="getTransaction" ref="tableRef"
        :showDetails="filterDashboard.recurring">
        <!--
          Seis columnas no entran en 360 px. Hoy la tabla toma su ancho natural
          (`min-w-max` en TablePaginate) y hay que arrastrar de costado para ver
          el monto: el dato más importante de la fila queda fuera de pantalla.

          El slot `custom-display` reemplaza la tabla entera, así que el
          `v-if` decide cuál de las dos existe — no hay dos árboles y uno
          escondido. Esto es lo mismo que ya hace CategoryView con su toggle.
        -->
        <template v-if="isMobile" #custom-display="{ items, loading }">
          <div v-if="loading" class="flex flex-col items-center gap-3 p-10">
            <div class="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
            <span class="font-medium text-gray-400">Cargando datos...</span>
          </div>
          <ul v-else-if="items.length" class="divide-y divide-gray-100 dark:divide-neutral-700">
            <li v-for="item in (items as ITransaction[])" :key="item.id">
              <TransactionListRow :transaction="item" @select="selectedTransaction = item" />
            </li>
          </ul>
          <div v-else class="p-10 text-center text-gray-400">
            <v-icon name="hi-database" scale="2" class="mb-2 opacity-20" />
            <p>No hay datos disponibles.</p>
          </div>
        </template>

        <template #cell(name)="{ row }">
          <TransactionNameCell :transaction="row" />
        </template>
        <template #cell(category)="{ row }">
          <div class="justify-center" style="width: 100%;">
            <v-select class="w-full" :options="optionsCategory" label="name" :reduce="(option: ICategory) => option.id"
              :filter-by="filterOptionByName" :model-value="row.category_id"
              @update:modelValue="(value: number | null) => onRowCategoryChange(row, value)" />
          </div>
        </template>
        <!--
          El color salía de `row.amount > 0`, y en la base `amount` es SIEMPRE
          positivo: 6287 gastos con mínimo 0.00, y el backend no le cambia el
          signo. O sea que esta columna pintaba de verde hasta los gastos. El
          dato que distingue uno de otro es `type_transaction`, no el signo.
        -->
        <template #cell(amount)="{ row }">
          <span class="font-semibold tabular-nums"
            :class="row.type_transaction === 'income' ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'">
            {{ row.type_transaction === 'income' ? '+' : '-' }}{{ formatCurrency(Math.abs(Number(row.amount))) }}
          </span>
        </template>
        <template #cell(type_transaction)="{ row }">
          <TypeTransactionBadge v-if="row.type_transaction" :type="row.type_transaction" />
        </template>
        <template #cell(actions)="{ row }">
          <!--
            `p-2 -m-2`: el ícono se ve igual, el área tocable pasa de 19x22 a
            35x38. El mínimo de WCAG 2.2 AA son 24x24, y uno de estos dos botones
            BORRA un movimiento — con el dedo, 19 px de ancho al lado de "editar"
            es pedir un borrado por accidente.
          -->
          <div class="flex gap-1">
            <button v-if="row.is_manual" @click="openEditModal(row.id)" class="text-blue-600 hover:text-blue-800 p-2 -m-2"
              title="Editar" aria-label="Editar transacción">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button v-if="row.is_manual" @click="deleteTransaction(row.id)" class="text-red-600 hover:text-red-800 p-2 -m-2 ml-3"
              title="Eliminar" aria-label="Eliminar transacción">
              <v-icon name="fa-trash-alt" />
            </button>
            <span v-else class="text-gray-400 cursor-not-allowed" v-tooltip="'Solo manuales'">
              <v-icon name="fa-edit" class="opacity-30" />
            </span>
          </div>
        </template>
      </Table>
    </div>
    <TransactionModal v-if="modalTransaction" v-model:modal="modalTransaction" :transaction="transactionToEdit"
      @saved="refreshTable" @close="modalTransaction = false" />
    <UpdateCategoryModal :show="modalUpdateCategoryOpen" :transactionData="transactionToUpdateCategory" :tags="tags"
      @close="modalUpdateCategoryOpen = false; transactionToUpdateCategory = null" @confirm="onConfirmUpdateCategory" />
    <TransactionActionsSheet v-if="selectedTransaction" :transaction="selectedTransaction" :categories="optionsCategory"
      @close="selectedTransaction = null" @update-category="onSheetCategoryChange" @edit="onSheetEdit"
      @delete="onSheetDelete" />
  </div>
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import BaseDrawer from "@/components/BaseDrawer.vue";
import BaseDynamicFilter from "@/components/BaseDynamicFilter.vue";
import type { FilterItem } from "@/components/BaseDynamicFilter.vue";
import BaseSwitch from "@/components/BaseSwitch.vue";
import TransactionModal from "@/views/transaction/components/TransactionModal.vue";
import TransactionNameCell from "@/views/transaction/components/TransactionNameCell.vue";
import TypeTransactionBadge from "@/views/transaction/components/TypeTransactionBadge.vue";
import UpdateCategoryModal from "@/views/transaction/components/UpdateCategoryModal.vue";
import TransactionListRow from "@/views/transaction/components/TransactionListRow.vue";
import TransactionActionsSheet from "@/views/transaction/components/TransactionActionsSheet.vue";
import { ref, computed, watch } from "vue";
import type { ComponentPublicInstance } from "vue";
import { useRoute } from "vue-router";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useTransactions } from "@/composables/useTransactions";
import { useInlineFilters } from "@/composables/useInlineFilters";
import { useIsMobile } from "@/composables/useMediaQuery";
import { formatCurrency } from "@/utils/formatters";
import { filterOptionByName } from "@/utils/search";
import type { ICategory } from "@/interfaces/ICategory";
import type { ITransaction } from "@/interfaces/ITransaction";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const showFilters = ref(false);
const isMobile = useIsMobile();

/** El movimiento cuya hoja de acciones está abierta. `null` es "ninguna". */
const selectedTransaction = ref<ITransaction | null>(null);

const refreshTable = () => {
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
};

const {
  filterDashboard,
  optionsCategory,
  tags,
  modalTransaction,
  transactionToEdit,
  modalUpdateCategoryOpen,
  transactionToUpdateCategory,
  getTransaction,
  updateCategory,
  onConfirmUpdateCategory,
  openCreateModal,
  openEditModal,
  deleteTransaction
} = useTransactions(refreshTable);

/**
 * Movimientos puede abrirse desde Pareto con la categoría y el periodo en la
 * query. Se aplican antes de que la tabla monte, así el primer fetch ya trae
 * el filtro correcto y el usuario puede seguir ajustándolo desde la pantalla.
 */
const route = useRoute();
const queryYear = Number(route.query.year);
const queryMonth = route.query.month;
const queryCategory = route.query.category;

if (Number.isFinite(queryYear) && queryYear > 0) {
  filterDashboard.filterDate.year = queryYear;
}

if (queryMonth === 'all') {
  // Una categoría anual se mira por año completo, no por un mes suelto.
  filterDashboard.filterDate.month = null;
} else if (typeof queryMonth === 'string') {
  const month = Number(queryMonth);
  if (Number.isFinite(month) && month > 0) {
    filterDashboard.filterDate.month = month - 1;
  }
}

if (typeof queryCategory === 'string' && queryCategory !== '') {
  filterDashboard.category = queryCategory === 'without_category' ? queryCategory : Number(queryCategory);
}

/**
 * Las tres acciones de la hoja cierran la hoja ANTES de disparar lo suyo.
 *
 * Las tres abren otra capa —el cuestionario de categoría, el modal de edición,
 * el confirmar de borrado— y dos superficies modales apiladas dejan al usuario
 * sin saber qué cierra el botón "atrás" del teléfono. La hoja ya hizo su
 * trabajo cuando eligieron.
 */
const onSheetCategoryChange = (categoryId: number) => {
  const transaction = selectedTransaction.value;
  if (!transaction) return;

  const category = optionsCategory.value.find((item) => item.id === categoryId);

  selectedTransaction.value = null;
  updateCategory(
    categoryId,
    transaction.detail_name,
    transaction.id,
    transaction.source_type,
    transaction.amount,
    transaction.type_transaction,
    transaction.date_operation,
    category?.name ?? null
  );
};

/**
 * La fila no se muta acá: la categoría se aplica recién cuando el usuario
 * confirma la hoja. Cerrar sin tocar «Listo» no debe guardar nada.
 */
const onRowCategoryChange = (row: ITransaction, categoryId: number | null) => {
  if (categoryId === null || categoryId === undefined) return;

  const category = optionsCategory.value.find((item) => item.id === categoryId);

  updateCategory(
    categoryId,
    row.detail_name,
    row.id,
    row.source_type,
    row.amount,
    row.type_transaction,
    row.date_operation,
    category?.name ?? null
  );
};

const onSheetEdit = () => {
  const id = selectedTransaction.value?.id;
  selectedTransaction.value = null;
  if (id) openEditModal(id);
};

const onSheetDelete = () => {
  const id = selectedTransaction.value?.id;
  selectedTransaction.value = null;
  if (id) deleteTransaction(id);
};

const allFilters = computed<FilterItem[]>(() => [
  {
    key: 'filterDate',
    label: 'Periodo',
    type: 'month-picker',
    props: {
      placeholder: 'Seleccionar mes'
    }
  },
  {
    key: 'type',
    label: 'Tipo',
    type: 'v-select',
    options: [
      { id: null, name: 'Todos los tipos' },
      { id: 'expense', name: 'Gasto' },
      { id: 'income', name: 'Ingreso' }
    ],
    props: {
      clearable: false,
      placeholder: 'Todos los tipos'
    }
  },
  {
    key: 'category',
    label: 'Categoría',
    type: 'v-select',
    options: [
      { id: null, name: 'Todas las categorías' },
      { id: 'without_category', name: 'Sin categorías' },
      ...optionsCategory.value
    ],
    props: {
      clearable: false,
      placeholder: 'Todas las categorías',
      filterBy: filterOptionByName
    }
  },
  {
    key: 'amount',
    label: 'Monto mínimo',
    type: 'money',
    props: {
      masked: false,
      thousands: ',',
      decimal: '.',
      precision: 2,
    }
  }
]);

/** Los tres filtros que más se usan y por eso se quedan a la vista. */
const INLINE_FILTER_KEYS = ['filterDate', 'type', 'category'];

const inlineFilterConfig = computed<FilterItem[]>(() =>
  allFilters.value.filter((item) => INLINE_FILTER_KEYS.includes(item.key))
);

/** El drawer conserva el set completo, apilado a ancho completo. */
const drawerFilterConfig = computed<FilterItem[]>(() =>
  allFilters.value.map((item) => ({ ...item, colSpan: 'col-span-12' }))
);

// Tres filtros + buscador + botón "Nueva": a 1024 el buscador quedaría
// demasiado angosto, así que la fila se arma recién desde 1152.
const { filtersInline, inlineFilterContainerClass } = useInlineFilters(inlineFilterConfig, {
  two: 1024,
  three: 1152
});

// Categoría necesita más ancho que periodo y tipo para que "Todas las
// categorías" no se parta en dos líneas.
const transactionFilterGridClass = 'grid grid-cols-[1fr_1fr_1.5fr]';

watch(filtersInline, (isInline) => {
  // Si la ventana creció mientras el drawer estaba abierto, no dejarlo tapando
  // filtros que ya se ven en la página.
  if (isInline) {
    showFilters.value = false;
  }
});

const fields = [
  {
    name: "Nombre",
    key: "name",
  },
  {
    name: "Monto",
    key: "amount",
  },
  {
    name: "Fecha de operación",
    key: "date_operation",
  },
  {
    name: "Tipo",
    key: "type_transaction",
  },
  {
    name: "Categoría",
    key: "category",
  },
  {
    name: "Acciones",
    key: "actions",
  }
];

</script>