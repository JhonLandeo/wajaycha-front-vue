<template>
  <div class="p-5">
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 p-5">
      <FilterCategory v-model="filterCategory" />
    </div>

    <div>
      <button class="btn-primary" @click="openModal(ActionType.CREATE)">
        Agregar
      </button>
    </div>

    <div>
      <TablePaginate 
        ref="tableRef" 
        :fields="fields" 
        :fetch-data="getCategory"
      >
        <template #cell(name)="{ row }">
          <span class="font-medium text-gray-700 dark:text-gray-200">{{ row.name }}</span>
        </template>

        <template #cell(monthly_budget)="{ row }">
          <span class="text-center block">{{ formatCurrency(row.monthly_budget) }}</span>
        </template>
        <template #cell(monthly_spent)="{ row }">
          <span class="text-center block">{{ formatCurrency(row.spent) }}</span>
        </template>
        <template #cell(available)="{ row }">
          <span class="text-center block font-bold" :class="row.available_budget < 0 ? 'text-red-500' : 'text-green-600'">
            {{ formatCurrency(row.available_budget) }}
          </span>
        </template>

        <template #cell(status)="{ row }">
          <div class="w-full max-w-[140px]">
            <div 
              class="inline-block mb-2 py-0.5 px-1.5 border text-xs font-medium rounded-lg"
              :class="textProgress(row.percentage_spent)"
            >
              {{ row.percentage_spent }}%
            </div>
            <div class="flex w-full h-2 bg-gray-200 rounded-full overflow-hidden dark:bg-neutral-700" role="progressbar">
              <div
                class="flex flex-col justify-center rounded-full overflow-hidden text-xs text-white text-center whitespace-nowrap transition-all duration-500"
                :class="bgProgress(row.percentage_spent)" 
                :style="{ width: `${Math.min(row.percentage_spent, 100)}%` }"
              ></div>
            </div>
          </div>
        </template>

        <template #cell(categorization_rules_count)="{ row }">
          <button 
            @click="openRuleModal(row.id)"
            class="bg-orange-100 hover:bg-orange-200 text-orange-800 text-xs font-medium px-2 py-0.5 rounded-full border border-orange-400 transition-colors"
          >
            {{ row.rule_quantity }} reglas
          </button>
        </template>

        <template #cell(actions)="{ row }">
          <div class="flex gap-3 justify-center">
            <button @click="openModal(ActionType.EDIT, row)" title="Editar">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteCategory(row.id)" title="Eliminar">
              <v-icon fill="red" name="fa-trash-alt" />
            </button>
          </div>
        </template>
      </TablePaginate>
    </div>
  </div>

  <EditOrCreateCategoryModal 
    v-if="modal" 
    v-model:modal="modal" 
    :categoryId="currentCategoryId" 
    :typeAction="currentAction" 
    :pareto-options="paretoClassification"
    @saved="refreshTable"
  />

  <RuleCategoryModal 
    v-if="ruleModal" 
    v-model:ruleModal="ruleModal" 
    :categoryId="currentCategoryId" 
  />
</template>

<script lang="ts" setup>
import { onMounted, ref, watch } from "vue";
import type { ICategory } from "./interfaces/ICategory";

// Componentes
import TablePaginate from "@/components/TablePaginate.vue";
import FilterCategory from "@/views/category/components/FilterCategory.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";
import RuleCategoryModal from "@/views/category/components/RuleCategoryModal.vue";

// Repositorios y Utilidades
import CategoryRepository from "@/repositories/CategoryRepository";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";

// --- TIPOS Y CONSTANTES ---
enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

const toast = useToast();

// --- ESTADO (REACTIVE STATE) ---
const modal = ref(false);
const ruleModal = ref(false);
const currentCategoryId = ref(0);
const currentAction = ref<ActionType>(ActionType.CREATE);
const paretoClassification = ref<ICategory[]>([]);

// Referencia tipada al componente Tabla para acceder a sus métodos
const tableRef = ref<InstanceType<typeof TablePaginate> | null>(null);

const filterCategory = ref({
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
});

const fields = [
  { name: "Nombre", key: "name" },
  { name: "Presupuesto", key: "monthly_budget", class: "text-center" },
  { name: "Gastado", key: "monthly_spent", class: "text-center" },
  { name: "Disponible", key: "available", class: "text-center" },
  { name: "Estado", key: "status", class: "w-32" },
  { name: "Reglas asignadas", key: "categorization_rules_count", class: "text-center" },
  { name: "Acciones", key: "actions", class: "text-center" },
];

// --- HELPERS ---

// Formateador de moneda nativo (Más limpio que concatenar "S/.")
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('es-PE', { 
    style: 'currency', 
    currency: 'PEN',
    minimumFractionDigits: 2 
  }).format(value);
};

const bgProgress = (percentage: number) => {
  if (percentage <= 50) return 'bg-green-600 dark:bg-green-500';
  if (percentage <= 80) return 'bg-yellow-500 dark:bg-yellow-500'; // Ajuste visual yellow
  return 'bg-red-600 dark:bg-red-500';
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) return 'text-green-700 bg-green-100 border-green-300 dark:bg-green-900/40 dark:border-green-700 dark:text-green-400';
  if (percentage <= 80) return 'text-yellow-700 bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700 dark:text-yellow-400';
  return 'text-red-700 bg-red-100 border-red-300 dark:bg-red-900/40 dark:border-red-700 dark:text-red-400';
};

// --- MÉTODOS DE DATOS ---

const getCategory = async (ctx = { per_page: 10, page: 1 }) => {
  try {
    const params = {
      per_page: ctx.per_page,
      page: ctx.page,
      year: filterCategory.value.year,
      month: filterCategory.value.month
    };
    const { data } = await CategoryRepository.index(params);
    return data;
  } catch (error) {
    console.error("Error fetching categories:", error);
    return { data: [], total: 0 }; // Estructura fallback segura
  }
};

const refreshTable = () => {
  tableRef.value?.refresh();
};

const deleteCategory = async (idToDelete: number) => {
  const result = await Swal.fire({
    title: "¿Estás seguro?",
    text: "Esta acción eliminará la categoría permanentemente.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar'
  });

  if (result.isConfirmed) {
    try {
      await CategoryRepository.delete(idToDelete);
      toast.success("Categoría eliminada correctamente");
      refreshTable();
    } catch (error) {
      toast.error("Hubo un error al eliminar la categoría");
      console.error(error);
    }
  }
};

const getParetoClassification = async () => {
  try {
    const { data } = await ParetoClassificationRepository.index();
    paretoClassification.value = data.data;
  } catch (error) {
    console.error("Error loading pareto:", error);
  }
};

// --- ACCIONES DE MODAL ---

const openModal = (type: ActionType, data?: { id: number }) => {
  currentAction.value = type;
  currentCategoryId.value = data?.id ?? 0;
  modal.value = true;
};

const openRuleModal = (id: number) => {
  currentCategoryId.value = id;
  ruleModal.value = true;
};

// --- LIFECYCLE & WATCHERS ---

onMounted(() => {
  getParetoClassification();
});

watch(filterCategory, () => {
    refreshTable();
  }, 
  { deep: true }
);
</script>