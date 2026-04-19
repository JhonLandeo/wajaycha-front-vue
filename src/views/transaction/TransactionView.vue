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
        <div class="flex gap-5">
          <div v-if="row.source_type == 'yape_unmatched'">
            <img v-lazy="{
              src: 'yape-icon.png',
              loading: 'yape-icon.png',
              error: 'yape-icon.png'
            }" class="h-6" alt="">
          </div>
          <div>
            <span v-if="row.frequency > 1 && row.category.id == null"
              class="bg-orange-100 text-orange-800 text-xs font-medium me-2 px-1.5 py-0.5 rounded-full border border-orange-400 ">
              {{ row.frequency }}
            </span>
            <span v-if="row.frequency_general" class="text-green-800 font-bold underline"
              v-tooltip="`${titleFrequencyGeneral(row.frequency_general, row.source_type)}`">
              {{ row.detail_name }}
            </span>
            <span v-else>
              {{ row.detail_name }}
            </span>
            <span v-if="row.is_manual"
              class="ml-2 bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-indigo-200">
              MANUAL
            </span>
            <strong v-if="row.message"> ({{ row.message }})</strong>
            <br>
            <span>{{ row.suggest_name }}</span>
            <div class="flex gap-1 flex-wrap mt-1" v-if="row.tags">
              <span v-for="{ tag } in row.tags"
                class="bg-blue-200 border border-blue-500 text-blue-900 text-xs font-medium px-1.5 py-0.5 rounded">{{
                  tag }}</span>
            </div>
          </div>
          <div class="flex flex-col gap-2" v-if="row.yape_trans">
            <template v-for="(item, index) in row.yape_trans" :key="index">
              <div
                class="bg-purple-100 text-purple-800 text-xs font-medium me-2 px-2.5 py-0.5 rounded  border border-purple-400 flex items-center gap-2">

                <img v-lazy="{
                  src: 'yape-icon.png',
                  loading: 'yape-icon.png',
                  error: 'yape-icon.png'
                }" class="h-6" alt="">
                <span v-tooltip="`${titleYape(item)}`">{{ item.detail_name }}</span>
              </div>
            </template>
          </div>
        </div>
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
        <template v-if="row.type_transaction">

          <div v-if="row.type_transaction == 'income'"
            class="inline-flex border border-green-600  px-2.5 py-0.5 rounded  text-xs bg-green-50">
            <span class="text-green-600 font-medium">Ingreso</span>
          </div>
          <div v-else class="inline-flex border border-red-600  px-2.5 py-0.5 rounded  text-xs bg-red-50">
            <span class="text-red-600 font-medium">Gasto</span>
          </div>
        </template>
      </template>
      <template #cell(actions)="{ row }">
        <div class="flex gap-2">
          <button v-if="row.is_manual" @click="openEditModal(row.id)" class="text-blue-600 hover:text-blue-800"
            title="Editar">
            <v-icon fill="orange" name="fa-edit" />
          </button>
          <button v-if="row.is_manual" @click="deleteTransaction(row.id)" class="text-red-600 hover:text-red-800"
            title="Eliminar">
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
    @close="modalTransaction = false; transactionToEdit = null" @saved="refreshTable" />
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import FilterTransaction from "@/views/transaction/components/FilterTransaction.vue";
import TransactionModal from "@/views/transaction/components/TransactionModal.vue";
import { onMounted, reactive, ref, watch, type Ref } from "vue";
import TransactionRepository from "@/repositories/TransactionRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";
import Swal from 'sweetalert2';
import type { ICategory } from "../category/interfaces/ICategory";
import type { IYapeTransaction } from "./interfaces/Itransaction";
import type { IPaginate } from "@/interfaces/IPaginate";
const toast = useToast();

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

const optionsCategory: Ref<ICategory[]> = ref([])

const modalDetail = ref(false);
const modalTransaction = ref(false);
const transactionToEdit = ref<any>(null);

const paginate: Ref<IPaginate> = ref({} as IPaginate);

const tags = ref([]);

let filterDashboard = reactive({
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
})

const store = useAuthStore()
const { auth } = storeToRefs(store)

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
  const { data } = await TransactionRepository.index(params);
  data.data.forEach((transaction: any) => {
    if (!transaction.category) {
      transaction.category = { id: null };
    }
  });
  paginate.value = data;
  return data;
};

const getCategory = async () => {
  const { data } = await CategoryRepository.all();
  optionsCategory.value = data;
};

const getTags = async () => {
  const { data } = await TagRepository.index();
  console.log(data);
  tags.value = data ?? [];
}

const updateCategory = async (category_id: number, name: string, transaction_id: number, source_type: string, amount: number, type_transaction: string, date_operation: string) => {
  await getTags();
  const optionsTags = tags.value.map((tag: any) => {
    return `<option value="${tag.id}">${tag.name}</option>`;
  }).join('');
  const question = await Swal.fire({
    title: "Estas seguro de realizar esta accion?",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    html: `
          <p>Descripcion: <strong>${name}</strong></p>
          <p>Fecha: <strong>${date_operation}</strong></p>
          <p class="inline-block">Monto: <strong>S/ ${amount}</strong></p> -
          <p class="inline-block">Tipo: <strong>${type_transaction == 'income' ? 'Ingreso' : 'Gasto'}</strong></p>
          <div class='flex items-center justify-center my-3'>
            <i>Es recurrente? </i>
            <div class="flex gap-3 ml-2">
              <label class="relative flex items-center cursor-pointer">
                <input name="recurrent" type="radio" value="recurrent_yes" class="reason-radio">
                <span>Si</span>
              </label>
              <label class="relative flex items-center cursor-pointer">
                <input name="recurrent" type="radio" value="recurrent_no" class="reason-radio" id="recurrent_no" checked>
                <span>No</span>
              </label>
            </div>
          </div>
          <!-- Radios de motivo -->
          <div class='mx-auto flex items-center justify-center my-3'>
            <i>Tuviste algún motivo?</i>
            <div class="flex gap-3 ml-2">

              <label class="relative flex items-center cursor-pointer">
                <input name="reason" type="radio" value="with_reason" class="reason-radio" id="reason_yes">
                <span>Si</span>
              </label>

              <label class="relative flex items-center cursor-pointer">
                <input name="reason" type="radio" value="no_reason" class="reason-radio" id="reason_no" checked>
                <span>No</span>
              </label>

            </div>
          </div>


          <!-- Select SOLO visible cuando eligen "Si" -->
          <div id="reason_container" class="hidden mt-2">
            <label class="block mb-1">Motivo:</label>
            <select id="reason_select" class="form-input w-full">
              <option value="">Seleccione un motivo</option>
              ${optionsTags}
            </select>
            <small id="reason_error" class="text-red-500 hidden">Debes seleccionar un motivo.</small>
          </div>
    `,
    didOpen: () => {
      const radios = document.querySelectorAll('.reason-radio');
      const container = document.getElementById('reason_container') as HTMLElement | null;

      const updateUI = () => {
        const selected = (document.querySelector('input[name="reason"]:checked') as HTMLInputElement | null)?.value;

        if (!container) return;

        if (selected === "with_reason") {
          container.classList.remove("hidden");
        } else {
          container.classList.add("hidden");
        }
      };

      updateUI();
      radios.forEach(r => r.addEventListener("change", updateUI));
    },
    preConfirm: () => {
      const reasonEl = document.querySelector('input[name="reason"]:checked') as HTMLInputElement | null;
      const reasonValue = reasonEl?.value;
      const recurrentEl = document.querySelector('input[name="recurrent"]:checked') as HTMLInputElement | null;
      const is_frequent = recurrentEl?.value === "recurrent_yes" ? true : false;
      const select = document.getElementById('reason_select') as HTMLSelectElement | null;
      const error = document.getElementById('reason_error') as HTMLElement | null;

      // Si eligió "Si", debe elegir un tag obligatoriamente
      if (reasonValue === "with_reason" && (!select || !select.value)) {
        if (error) {
          error.classList.remove("hidden");
        }
        return false; // Evita cerrar el Swal
      }

      return {
        reason: reasonValue,
        tag_id: (select && select.value) ? Number(select.value) : null,
        is_frequent
      };
    },
    showCancelButton: true,
    confirmButtonText: 'Si',
  })
  if (!question.value) return;

  // Valores enviados por preConfirm()
  const { reason, tag_id, is_frequent } = question.value;

  const params = {
    category_id,
    name,
    transaction_id,
    source_type,
    month: filterDashboard.filterDate?.month + 1,
    year: filterDashboard.filterDate?.year,
    reason,
    tag_id,
    is_frequent
  };
  await TransactionRepository.update(transaction_id, params);
  toast.success("Categoria actualizado exitosamente", {
    timeout: 2000
  });
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const refreshTable = () => {
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const openCreateModal = () => {
  transactionToEdit.value = null;
  modalTransaction.value = true;
}

const openEditModal = async (id: number) => {
  const { data } = await TransactionRepository.show(id);
  transactionToEdit.value = data;
  modalTransaction.value = true;
}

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
      refreshTable();
    } catch (error) {
      toast.error("Error al eliminar la transacción");
    }
  }
}

const options: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
};

const titleYape = (data: IYapeTransaction) => {
  const day = new Date(data.date_operation);
  const formattedDate = new Intl.DateTimeFormat('es-ES', options).format(day);
  return formattedDate
}

interface IFrequencyItem {
  name: string;
  count: number;
}

const titleFrequencyGeneral = (data: string, source_type: string): string[] => {
  if (source_type === 'yape_unmatched') {
    return ['Transaccion de Yape'];
  }
  const parsedData: IFrequencyItem[] = JSON.parse(data);
  return parsedData.map((item: IFrequencyItem) => {
    return `${item.name} - ${item.count} `;
  });
}

const findSuggestions = async () => {
  await TransactionRepository.findSuggestions()
  toast.success("Se esta realizando la busqueda", {
    timeout: 2000
  });
}

import type TablePaginate from "@/components/TablePaginate.vue";
import type { ComponentPublicInstance } from "vue";
import TagRepository from "@/repositories/TagRepository";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

watch(
  () => ({ ...filterDashboard }),
  async (newVal, oldVal) => {
    if (tableRef.value && newVal != oldVal) {
      (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
    }
  },
  {
    immediate: true
  }
);

onMounted(() => {
  getCategory();
});
</script>