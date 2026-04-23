<template>
  <div class=" p-5">
    <div>
      <FilterTransaction v-model="filterDashboard" />
    </div>
    <div class="flex gap-3">
      <div>
        <button @click="findSuggestions" class="btn btn-primary">Buscar sugerencias</button>
      </div>
      <div>
        <button @click="openCreateModal" class="btn btn-primary">Nuevo</button>
      </div>
    </div>
    <Table class="basis-full w-full" :fields="fields" :fetch-data="getTransaction" ref="tableRef"
      :showDetails="filterDashboard.recurring">
      <template #cell(name)="{ row }">
        <TransactionNameCell :transaction="row" />
      </template>
      <template #cell(category)="{ row }">
        <div class="justify-center" style="width: 100%;">
          <v-select class="w-full" :options="optionsCategory" label="name" :reduce="(option: ICategory) => option.id"
            v-model="row.category_id" :disabled="!row.is_manual"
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
        <div class="flex gap-2">
          <button v-if="row.is_manual" @click="openEditModal(row.id)" class="text-blue-600 hover:text-blue-800"
            title="Editar" aria-label="Editar transacción">
            <v-icon fill="orange" name="fa-edit" />
          </button>
          <button v-if="row.is_manual" @click="deleteTransaction(row.id)" class="text-red-600 hover:text-red-800"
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
  <TransactionModal v-if="modalTransaction" :transaction="transactionToEdit"
  <UpdateCategoryModal
    :show="modalUpdateCategoryOpen"
    :transactionData="transactionToUpdateCategory"
    :tags="tags"
    @close="modalUpdateCategoryOpen = false; transactionToUpdateCategory = null"
    @confirm="onConfirmUpdateCategory"
  />
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import FilterTransaction from "@/views/transaction/components/FilterTransaction.vue";
import TransactionModal from "@/views/transaction/components/TransactionModal.vue";
import TransactionNameCell from "@/views/transaction/components/TransactionNameCell.vue";
import TypeTransactionBadge from "@/views/transaction/components/TypeTransactionBadge.vue";
import UpdateCategoryModal from "@/views/transaction/components/UpdateCategoryModal.vue";
import { ref } from "vue";
import type { ComponentPublicInstance } from "vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useTransactions } from "@/composables/useTransactions";
import type { ICategory } from "@/interfaces/ICategory";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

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
  deleteTransaction,
  findSuggestions
} = useTransactions(refreshTable);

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
    name: "Fecha de operacion",
    key: "date_operation",
  },
  {
    name: "Tipo",
    key: "type_transaction",
  },
  {
    name: "Categoria",
    key: "category",
  },
  {
    name: "Acciones",
    key: "actions",
  }
];

</script>