import { ref, computed, watch } from "vue";
import { useToast } from "vue-toastification";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import type { IParetoClassificationContext, IPareto, IParetoCategory } from "@/interfaces/IPareto";

export enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

export function usePareto() {
  const toast = useToast();
  const modal = ref(false);
  const categoryModal = ref(false);
  const loading = ref(false);
  const currentParetoId = ref(0);
  const currentCategoryIdForEdit = ref(0);
  const currentAction = ref<ActionType>(ActionType.CREATE);
  const categoryAction = ref<ActionType>(ActionType.EDIT);
  const paretoData = ref<IPareto[]>([]);

  const filterMonth = ref<number | null>(new Date().getMonth() + 1);
  const filterYear = ref<number | null>(new Date().getFullYear());

  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  const years = computed(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2024;
    const yearsArray = [];
    for (let y = startYear; y <= currentYear + 1; y++) {
      yearsArray.push(y);
    }
    return yearsArray;
  });

  const getParetoClassification = async (ctx: IParetoClassificationContext = { per_page: 10, page: 1 }) => {
    if (loading.value) return;
    loading.value = true;
    try {
      const params = {
        per_page: ctx.per_page,
        page: ctx.page,
        month: filterMonth.value,
        year: filterYear.value
      };
      const response = await ParetoClassificationRepository.index(params);
      if (response && response.data) {
        paretoData.value = response.data.data || [];
        return response.data;
      }
    } catch (error) {
      console.error("Error fetching Pareto classifications:", error);
      toast.error("Error al cargar las clasificaciones");
    } finally {
      loading.value = false;
    }
  };

  /**
   * Los totales del REPORTE, no de una banda. El backend los repite en cada fila
   * porque la respuesta es una lista pelada de bandas, asi que alcanza con leer
   * la primera.
   *
   * El `?? 0` cubre dos casos reales, no una paranoia: la lista vacia mientras
   * carga, y un backend desplegado que todavia no manda `total_budgeted`. El
   * 2026-08-19 esa segunda posibilidad llego a produccion y pinto `NaN%` en cada
   * categoria; `describeAllocation` la vuelve a cubrir aguas abajo.
   */
  const totalIncome = computed(() => paretoData.value[0]?.total_income ?? 0);
  const totalBudgeted = computed(() => paretoData.value[0]?.total_budgeted ?? 0);

  const refreshTable = () => {
    getParetoClassification();
  };

  const openModal = (type: ActionType, data?: { id: number }) => {
    currentAction.value = type;
    currentParetoId.value = data?.id ?? 0;
    modal.value = true;
  };

  const handleCategoryReassigned = async ({ categoryId, newParetoId }: { categoryId: number, newParetoId: number }) => {
    try {
      await CategoryRepository.patchPareto(categoryId, newParetoId);
      toast.success("Categoría reasignada correctamente");
      refreshTable();
    } catch (error) {
      console.error("Error reassigning category:", error);
      toast.error("Error al reasignar la categoría");
      refreshTable();
    }
  };

  const handleEditCategory = (category: IParetoCategory) => {
    currentCategoryIdForEdit.value = category.id;
    categoryAction.value = ActionType.EDIT;
    categoryModal.value = true;
  };

  watch([filterMonth, filterYear], () => {
    refreshTable();
  });

  return {
    modal,
    categoryModal,
    loading,
    currentParetoId,
    currentCategoryIdForEdit,
    currentAction,
    categoryAction,
    paretoData,
    totalIncome,
    totalBudgeted,
    filterMonth,
    filterYear,
    months,
    years,
    getParetoClassification,
    refreshTable,
    openModal,
    handleCategoryReassigned,
    handleEditCategory
  };
}
