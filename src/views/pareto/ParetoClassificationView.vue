<template>
  <div class="p-5">
    <div class="mb-8">
      <PiggySaving v-if="savingsData" :total-income="savingsData.totalIncome" :total-savings="savingsData.totalSavings"
        :savings-goal-percentage="savingsData.goalPercentage" />
    </div>

    <div class="flex justify-between items-center mb-5">
      <button class="btn btn-primary flex items-center gap-2" @click="openModal(ActionType.CREATE)">
        <v-icon name="hi-solid-plus" /> Agregar
      </button>
    </div>

    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <Table :fields="fields" :fetch-data="getParetoClassification" ref="tableRef">
        <template #cell(percentage)="{ row }">
          <span class="font-semibold text-gray-700">{{ row.percentage }}%</span>
        </template>

        <template #cell(category_names)="{ row }">
          <div class="flex flex-wrap gap-1 max-w-xs">
            <span v-for="cat in row.category_names?.slice(0, 3)" :key="cat"
              class="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
              {{ cat }}
            </span>
            <span @click="row.showAllCategories = !row.showAllCategories" v-if="row.category_names?.length > 3"
              class="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs font-medium cursor-pointer">
              {{ row.showAllCategories ? 'Ver menos' : `+${row.category_names.length - 3}` }}
            </span>
            <template v-if="row.category_names?.length > 3 && row.showAllCategories">
              <span v-for="cat in row.category_names.slice(3)" :key="cat"
                class="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                {{ cat }}
              </span>
            </template>
            <span v-if="!row.category_names || row.category_names.length === 0" class="text-gray-400 italic text-xs">
              Sin categorías
            </span>
          </div>
        </template>

        <template #cell(budget)="{ row }">
          <div class="w-48">
            <div class="flex justify-between text-xs mb-1">
              <span :class="row.percentage_spent > 100 ? 'text-red-600 font-bold' : 'text-gray-500'">
                {{ formatCurrency(row.spent) }}
              </span>
              <span class="text-gray-400">/ {{ formatCurrency(row.monthly_budget) }}</span>
            </div>
            <div class="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full transition-all duration-500"
                :class="getProgressColor(row.percentage_spent)"
                :style="{ width: `${Math.min(100, row.percentage_spent)}%` }"></div>
            </div>
          </div>
        </template>

        <template #cell(actions)="{ row }">
          <div class="flex gap-3">
            <button @click="openModal(ActionType.EDIT, { id: row.id })"
              class="p-1.5 hover:bg-orange-50 rounded-lg transition-colors" title="Editar">
              <v-icon fill="#f97316" name="fa-edit" />
            </button>
            <button @click="deleteParetoClassification(row.id)"
              class="p-1.5 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
              <v-icon fill="#ef4444" name="fa-trash-alt" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
  <EditOrCreateParetoModal v-if="modal" :typeAction="currentAction" :paretoId="currentParetoId" v-model:modal="modal"
    @saved="refreshTable()" />
</template>

<script lang="ts" setup>
import { onMounted, ref, computed, type ComponentPublicInstance, type Ref } from "vue";

import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";

import type TablePaginate from "@/components/TablePaginate.vue";
import Table from "@/components/TablePaginate.vue";
import EditOrCreateParetoModal from "@/views/pareto/components/EditOrCreateParetoModal.vue";
import PiggySaving from "@/views/pareto/components/PiggySaving.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";

import type { IParetoClassificationContext } from "@/repositories/interfaces/IParetoClassification";
import type { IPareto } from "@/views/pareto/interfaces/IPareto";

enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

const toast = useToast();
const modal = ref(false);
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const currentParetoId: Ref<number> = ref(0);
const currentAction = ref<ActionType>(ActionType.CREATE);
const paretoData = ref<IPareto[]>([]);

const fields = [
  { name: "Nombre", key: "name" },
  { name: "Meta %", key: "percentage" },
  { name: "Categorías", key: "category_names" },
  { name: "Presupuesto (Gasto/Mes)", key: "budget" },
  { name: "Acciones", key: "actions" },
];

const savingsData = computed(() => {
  const ahorroPareto = paretoData.value.find(p => p.name.toLocaleLowerCase().includes('ahorro'));
  if (!ahorroPareto && paretoData.value.length === 0) return null;

  return {
    totalIncome: paretoData.value[0]?.total_income || 0,
    totalSavings: ahorroPareto?.spent || 0,
    goalPercentage: ahorroPareto?.percentage || 20
  };
});

const getParetoClassification = async (ctx: IParetoClassificationContext = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  }
  const { data } = await ParetoClassificationRepository.index(params);
  paretoData.value = data.data;
  paretoData.value.forEach(p => {
    p.showAllCategories = false;
  });
  return data;
};

const getProgressColor = (percentage: number) => {
  if (percentage >= 100) return 'bg-red-500';
  if (percentage >= 80) return 'bg-orange-500';
  return 'bg-green-500';
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
};

const deleteParetoClassification = async (id: number) => {
  const response = await Swal.fire({
    title: "¿Estás seguro?",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar'
  })
  if (response.isConfirmed) {
    try {
      await ParetoClassificationRepository.delete(id);
      toast.success("Registro eliminado correctamente");
      refreshTable();
    } catch (error) {
      toast.error("No se pudo eliminar el registro");
    }
  }
}

const openModal = (type: ActionType, data?: { id: number }) => {
  currentAction.value = type;
  currentParetoId.value = data?.id ?? 0;
  modal.value = true;
};

const refreshTable = () => {
  tableRef.value?.refresh();
};

</script>