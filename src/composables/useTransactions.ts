import { ref, reactive, onMounted, watch } from "vue";
import TransactionRepository from "@/repositories/TransactionRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import TagRepository from "@/repositories/TagRepository";
import { useToast } from "vue-toastification";
import Swal from 'sweetalert2';
import type { ICategory } from "@/interfaces/ICategory";
import type { ITransaction, IPaginatedResponse, IFilterDashboard } from "@/interfaces/ITransaction";
import type { ITag } from "@/interfaces/ITag";

export function useTransactions(onRefreshTable: () => void) {
  const toast = useToast();

  const optionsCategory = ref<ICategory[]>([]);
  const tags = ref<ITag[]>([]);
  const paginate = ref<IPaginatedResponse<ITransaction>>({} as IPaginatedResponse<ITransaction>);

  const modalTransaction = ref(false);
  const transactionToEdit = ref<ITransaction | null>(null);

  const modalUpdateCategoryOpen = ref(false);
  const transactionToUpdateCategory = ref<any>(null);

  const filterDashboard = reactive<IFilterDashboard>({
    filterDate: {
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
    },
    type: null,
    amount: '0.00',
    search: null,
    category: null,
    recurring: false,
    weekend: false,
    workday: false
  });

  const getTransaction = async (ctx = { per_page: 10, page: 1 }) => {
    const params = {
      per_page: ctx.per_page,
      page: ctx.page,
      year: filterDashboard.filterDate?.year ?? null,
      month: filterDashboard.filterDate?.month + 1 || null,
      type: filterDashboard.type,
      amount: filterDashboard.amount,
      search: filterDashboard.search,
      category: filterDashboard.category,
      recurring: filterDashboard.recurring,
      weekend: filterDashboard.weekend,
      workday: filterDashboard.workday
    };
    const { data } = await TransactionRepository.index(params as any);
    data.data.forEach((transaction: ITransaction) => {
      if (!transaction.category) {
        transaction.category = { id: null };
      }
    });
    paginate.value = data as any as IPaginatedResponse<ITransaction>;
    return data;
  };

  const getCategoryAndTags = async () => {
    try {
      const [catRes, tagsRes] = await Promise.all([
        CategoryRepository.all(),
        TagRepository.index()
      ]);
      optionsCategory.value = catRes.data;
      tags.value = tagsRes.data ?? [];
    } catch (e) {
      console.error(e);
    }
  };

  const updateCategory = (category_id: number, name: string, transaction_id: number, source_type: string, amount: number, type_transaction: string, date_operation: string) => {
    transactionToUpdateCategory.value = {
      category_id,
      name,
      transaction_id,
      source_type,
      amount,
      type_transaction,
      date_operation
    };
    modalUpdateCategoryOpen.value = true;
  };

  const onConfirmUpdateCategory = async (payload: { reason: string, tag_id: number | null, is_frequent: boolean }) => {
    if (!transactionToUpdateCategory.value) return;
    const { reason, tag_id, is_frequent } = payload;
    const { category_id, name, transaction_id, source_type, amount, type_transaction, date_operation } = transactionToUpdateCategory.value;

    const updatePayload = {
      category_id,
      name,
      transaction_id,
      source_type,
      amount,
      type_transaction,
      date_operation,
      month: filterDashboard.filterDate?.month + 1,
      year: filterDashboard.filterDate?.year,
      reason,
      tag_id,
      is_frequent
    };

    modalUpdateCategoryOpen.value = false;

    try {
      await TransactionRepository.update(transaction_id, updatePayload);
      toast.success("Categoría actualizada exitosamente", { timeout: 2000 });
      onRefreshTable();
    } catch (e) {
      toast.error("Error al actualizar la categoría");
    }
  };

  const openCreateModal = () => {
    transactionToEdit.value = null;
    modalTransaction.value = true;
  };

  const openEditModal = async (id: number) => {
    try {
      const { data } = await TransactionRepository.show(id);
      transactionToEdit.value = data;
      modalTransaction.value = true;
    } catch (e) {
      toast.error("Error al obtener la transacción");
    }
  };

  const deleteTransaction = async (id: number) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: "No podrás revertir esta acción",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await TransactionRepository.destroy(id);
        toast.success("Transacción eliminada exitosamente");
        onRefreshTable();
      } catch (error) {
        toast.error("Error al eliminar la transacción");
      }
    }
  };

  const findSuggestions = async () => {
    await TransactionRepository.findSuggestions();
    toast.success("Se está realizando la búsqueda", { timeout: 2000 });
  };

  watch(
    () => ({ ...filterDashboard }),
    async (newVal, oldVal) => {
      // Usaremos un JSON stringify o simplemente referenciadores para asegurar que cambien los filtros
      if (newVal !== oldVal) {
        onRefreshTable();
      }
    },
    { deep: true, immediate: true }
  );

  onMounted(() => {
    getCategoryAndTags();
  });

  return {
    filterDashboard,
    optionsCategory,
    tags,
    paginate,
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
  };
}
