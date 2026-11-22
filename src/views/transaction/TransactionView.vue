<template>
  <div class="flex h-full flex-col gap-4 overflow-hidden bg-surface-raised/50 p-4 md:p-6">
    <TransactionToolbar :filter="filterDashboard" :categories="optionsCategory" @create="openCreateModal" />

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
            <div class="h-8 w-8 animate-spin rounded-full border-4 border-action-solid border-t-transparent"></div>
            <span class="font-medium text-ink-faint">Cargando datos...</span>
          </div>
          <ul v-else-if="items.length" class="divide-y divide-line-soft">
            <li v-for="item in (items as ITransaction[])" :key="item.id">
              <TransactionListRow :transaction="item" @select="selectedTransaction = item" />
            </li>
          </ul>
          <div v-else class="p-10 text-center text-ink-faint">
            <v-icon name="hi-database" scale="2" class="mb-2 opacity-20" />
            <p>No hay datos disponibles.</p>
          </div>
        </template>

        <template #cell(name)="{ row }">
          <TransactionNameCell :transaction="row" />
        </template>
        <template #cell(category)="{ row }">
          <div class="w-full">
            <Button v-if="row.has_splits" variant="ghost" size="sm" class="w-full"
              @click="openSplit(row.id)">
              Repartido
            </Button>
            <BaseSelect v-else class="w-full" :options="categoryOptions" :filter-by="filterOptionByName"
              :model-value="row.category_id"
              @update:model-value="(value: number | null) => onRowCategoryChange(row, value)" />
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
            :class="row.type_transaction === 'income' ? 'text-success' : 'text-danger'">
            {{ row.type_transaction === 'income' ? '+' : '-' }}{{ formatCurrency(Math.abs(Number(row.allocated_amount ?? row.amount))) }}
          </span>
          <span v-if="row.allocated_amount != null && Number(row.allocated_amount) !== Number(row.amount)"
            class="block text-xs text-ink-faint tabular-nums">
            de {{ formatCurrency(Number(row.amount)) }}
          </span>
        </template>
        <template #cell(type_transaction)="{ row }">
          <TypeTransactionBadge v-if="row.type_transaction" :type="row.type_transaction" />
        </template>
        <template #cell(actions)="{ row }">
          <!--
            IconButton ya garantiza el objetivo táctil de 44x44. El span queda
            para las filas importadas, que no se editan: un botón deshabilitado
            no explica por qué, el tooltip sí.
          -->
          <div class="flex gap-1">
            <IconButton v-if="row.type_transaction === 'expense'" icon="hi-adjustments"
              :label="row.has_splits ? 'Editar reparto' : 'Dividir movimiento'" variant="ghost" tone="info"
              @click="openSplit(row.id)" />
            <IconButton v-if="row.is_manual" icon="fa-edit" label="Editar transacción" variant="ghost"
              tone="info" @click="openEditModal(row.id)" />
            <IconButton v-if="row.is_manual" icon="fa-trash-alt" label="Eliminar transacción" variant="danger"
              @click="requestDelete(row.id)" />
            <span v-else class="cursor-not-allowed text-ink-faint" v-tooltip="'Solo manuales'">
              <v-icon name="fa-edit" class="opacity-30" />
            </span>
          </div>
        </template>
      </Table>
    </div>
    <TransactionModal v-if="modalTransaction" v-model:modal="modalTransaction" :transaction="transactionToEdit"
      @saved="refreshTable" @close="modalTransaction = false" @split="onEditSplit" />
    <UpdateCategoryModal :show="modalUpdateCategoryOpen" :transactionData="transactionToUpdateCategory" :tags="tags"
      @close="modalUpdateCategoryOpen = false; transactionToUpdateCategory = null" @confirm="onConfirmUpdateCategory" />
    <TransactionActionsSheet v-if="selectedTransaction" :transaction="selectedTransaction" :categories="optionsCategory"
      @close="selectedTransaction = null" @update-category="onSheetCategoryChange" @edit="onSheetEdit"
      @delete="onSheetDelete" @split="onSheetSplit" />
    <TransactionSplitModal v-if="splitTransactionId" :transaction-id="splitTransactionId"
      :categories="optionsCategory" @close="splitTransactionId = null" @saved="onSplitSaved" />
    <ConfirmDialog
      v-model="confirmDeleteOpen"
      title="Eliminar movimiento"
      message="No podrás revertir esta acción."
      confirm-text="Sí, eliminar"
      :loading="deleting"
      @confirm="confirmDelete" />
  </div>
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import type { SelectOption } from "@/components/BaseSelect.vue";
import Button from "@/components/Button.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import IconButton from "@/components/IconButton.vue";
import TransactionModal from "@/views/transaction/components/TransactionModal.vue";
import TransactionNameCell from "@/views/transaction/components/TransactionNameCell.vue";
import TransactionSplitModal from "@/views/transaction/components/TransactionSplitModal.vue";
import TypeTransactionBadge from "@/views/transaction/components/TypeTransactionBadge.vue";
import UpdateCategoryModal from "@/views/transaction/components/UpdateCategoryModal.vue";
import TransactionListRow from "@/views/transaction/components/TransactionListRow.vue";
import TransactionToolbar from "@/views/transaction/components/TransactionToolbar.vue";
import TransactionActionsSheet from "@/views/transaction/components/TransactionActionsSheet.vue";
import { ref, computed } from "vue";
import type { ComponentPublicInstance } from "vue";
import { useRoute } from "vue-router";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useTransactions } from "@/composables/useTransactions";
import { useIsMobile } from "@/composables/useMediaQuery";
import { formatCurrency } from "@/utils/formatters";
import { filterOptionByName } from "@/utils/search";
import type { ITransaction } from "@/interfaces/ITransaction";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const isMobile = useIsMobile();

/** El movimiento cuya hoja de acciones está abierta. `null` es "ninguna". */
const selectedTransaction = ref<ITransaction | null>(null);

/** El movimiento cuyo reparto se está editando. `null` es "ninguno". */
const splitTransactionId = ref<number | null>(null);

const confirmDeleteOpen = ref(false);
const pendingDeleteId = ref<number | null>(null);
const deleting = ref(false);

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

const categoryOptions = computed<SelectOption<number | null>[]>(() =>
  optionsCategory.value.map((category) => ({ value: category.id, label: category.name }))
);

/**
 * El borrado se confirma en la vista y no en el composable: el composable no
 * puede montar un diálogo, y `Swal` dejaba el texto destructivo fuera del
 * design system. La vista es dueña de la superficie; el composable, del dato.
 */
const requestDelete = (id: number) => {
  pendingDeleteId.value = id;
  confirmDeleteOpen.value = true;
};

const confirmDelete = async () => {
  const id = pendingDeleteId.value;
  if (id === null) return;

  deleting.value = true;
  await deleteTransaction(id);
  deleting.value = false;
  confirmDeleteOpen.value = false;
  pendingDeleteId.value = null;
};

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
  if (id) requestDelete(id);
};

const openSplit = (id: number) => {
  splitTransactionId.value = id;
};

const onSheetSplit = () => {
  const id = selectedTransaction.value?.id;
  selectedTransaction.value = null;
  if (id) openSplit(id);
};

const onSplitSaved = () => {
  refreshTable();
  splitTransactionId.value = null;
};

const onEditSplit = () => {
  const id = transactionToEdit.value?.id;
  modalTransaction.value = false;
  if (id) openSplit(id);
};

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