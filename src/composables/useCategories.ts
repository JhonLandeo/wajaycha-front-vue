import { ref, watch } from "vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";

export enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

export function useCategories(onRefreshTable: () => void) {
  const toast = useToast();

  const modal = ref(false);
  const ruleModal = ref(false);
  const currentCategoryId = ref(0);
  const currentAction = ref<ActionType>(ActionType.CREATE);

  const filterCategory = ref({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    search: '',
  });

  const getCategory = async (ctx = { per_page: 10, page: 1 }) => {
    try {
      const params = {
        per_page: ctx.per_page,
        page: ctx.page,
        year: filterCategory.value.year,
        month: filterCategory.value.month,
        search: filterCategory.value.search
      };
      const { data } = await CategoryRepository.index(params);
      return data;
    } catch (error) {
      console.error("Error fetching categories:", error);
      return { data: [], total: 0 };
    }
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
        onRefreshTable();
      } catch (e) {
        toast.error("Error al eliminar la categoría");
      }
    }
  };

  const openModal = (type: ActionType, data?: { id: number }) => {
    currentAction.value = type;
    currentCategoryId.value = data?.id ?? 0;
    modal.value = true;
  };

  const openRuleModal = (id: number) => {
    currentCategoryId.value = id;
    ruleModal.value = true;
  };

  watch(filterCategory, () => {
    onRefreshTable();
  }, { deep: true });

  return {
    modal,
    ruleModal,
    currentCategoryId,
    currentAction,
    filterCategory,
    getCategory,
    deleteCategory,
    openModal,
    openRuleModal
  };
}
