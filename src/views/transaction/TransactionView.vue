<template>
  <div class="h-full bg-gray-50/50 dark:bg-neutral-900/50 p-4 md:p-6 overflow-hidden flex flex-col gap-4">
    <!-- Header Section -->
    <div class="flex-shrink-0 mb-4">
      <div
        class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-neutral-800 p-4 rounded-3xl shadow-sm border border-gray-100 dark:border-neutral-700">

        <div class="flex flex-1 items-center gap-3">
          <!-- Search Bar (Always visible) -->
          <div class="relative flex-1 max-w-md">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3">
              <v-icon name="hi-search" class="text-gray-400" />
            </span>
            <input v-model="filterDashboard.search" type="text" placeholder="Buscar transacción..."
              class="form-input !pl-12 w-full bg-gray-50 dark:bg-neutral-900 border-transparent rounded-2xl h-10 text-sm focus:bg-white" />
          </div>

          <button @click="showFilters = !showFilters"
            :class="[showFilters ? 'bg-primary text-white border-primary shadow-primary/20' : 'bg-white dark:bg-neutral-800 text-gray-500 border-gray-100 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700/50']"
            class="flex items-center justify-center w-10 h-10 rounded-2xl transition-all border shadow-sm active:scale-95 group"
            title="Filtros" aria-label="Mostrar filtros">
            <v-icon name="hi-adjustments" :class="{ 'scale-110': showFilters }" class="transition-transform" />
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button @click="openCreateModal"
            class="btn-primary flex items-center gap-2 px-6 h-10 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 active:scale-95 transition-all text-sm font-bold">
            <v-icon name="hi-plus" />
            <span>Nueva</span>
          </button>
        </div>
      </div>

      <!-- Sliding Filter Drawer -->
      <BaseDrawer v-model="showFilters" title="Filtros de transacciones">
        <BaseDynamicFilter v-model="filterDashboard" :config="filterConfig">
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
        <template #cell(name)="{ row }">
          <TransactionNameCell :transaction="row" />
        </template>
        <template #cell(category)="{ row }">
          <div class="justify-center" style="width: 100%;">
            <v-select class="w-full" :options="optionsCategory" label="name" :reduce="(option: ICategory) => option.id"
              v-model="row.category_id"
              @update:modelValue="(value: number) => updateCategory(value, row.detail_name, row.id, row.source_type, row.amount, row.type_transaction, row.date_operation)" />
          </div>
        </template>
        <template #cell(amount)="{ row }">
          <span class="text-center" :class="row.amount > 0 ? 'text-green-600' : 'text-red-600'">
            {{ row.amount }}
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
import { ref, computed } from "vue";
import type { ComponentPublicInstance } from "vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useTransactions } from "@/composables/useTransactions";
import type { ICategory } from "@/interfaces/ICategory";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const showFilters = ref(false);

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

const filterConfig = computed<FilterItem[]>(() => [
  {
    key: 'filterDate',
    label: 'Periodo',
    type: 'month-picker',
    colSpan: 'col-span-12',
    props: {
      placeholder: 'Seleccionar mes'
    }
  },
  {
    key: 'type',
    label: 'Tipo',
    type: 'select',
    colSpan: 'col-span-12',
    options: [
      { id: null, name: "Todos los tipos" },
      { id: 'expense', name: "Gasto" },
      { id: 'income', name: "Ingreso" }
    ]
  },
  {
    key: 'category',
    label: 'Categoría',
    type: 'v-select',
    colSpan: 'col-span-12',
    options: [
      { id: null, name: 'Todas las categorías' },
      { id: 'without_category', name: 'Sin categorías' },
      ...optionsCategory.value
    ],
    props: {
      placeholder: 'Todas las categorías'
    }
  },
  {
    key: 'amount',
    label: 'Monto mínimo',
    type: 'money',
    colSpan: 'col-span-12',
    props: {
      masked: false,
      thousands: ',',
      decimal: '.',
      precision: 2,
    }
  }
]);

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