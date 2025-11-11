<template>
  <div class=" p-5">
    <div>
      <FilterTransaction v-model="filterDashboard" />
    </div>
    <div class="flex gap-3">

      <div>
        <button @click="openDetailModal" class="btn btn-primary">Transacciones frecuentes</button>
      </div>
      <div>
        <button @click="findSuggestions" class="btn btn-primary">Buscar sugerencias</button>
      </div>
    </div>
    <!-- <div class="flex flex-col lg:flex-row"> -->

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
              v-tooltip="`${titleFrequencyGeneral(row.frequency_general)}`">
              {{ row.detail_name }}
            </span>
            <span v-else>
              {{ row.detail_name }}
            </span>
            <br>
            <span>{{ row.suggest_name }}</span>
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
    </Table>

    <!-- <Table class="basis-full w-full lg:basis-4/12" :fields="fieldsCategory" :fetch-data="getSummaryByCategory">
      </Table> -->

    <!-- </div> -->
  </div>
  <DetailModal v-if="modalDetail" @close="modalDetail = false">

  </DetailModal>
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import FilterTransaction from "@/views/transaction/components/FilterTransaction.vue";
import DetailModal from "@/views/transaction/components/DetailModal.vue";
import { onMounted, reactive, ref, watch, type Ref } from "vue";
import TransactionRepository from "@/repositories/TransactionRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import DetailRepository from "@/repositories/DetailRepository";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";
import Swal from 'sweetalert2';
import type { ICategory } from "../category/interfaces/ICategory";
import type { IYapeTransaction } from "./interfaces/Itransaction";
import type { IPaginate } from "@/interfaces/IPaginate";
// import PiggySaving from "@/views/transaction/components/PiggySaving.vue";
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
];

const fieldsCategory = [
  {
    name: 'Nombre',
    key: 'name'
  },
  {
    name: 'Cantidad',
    key: 'quantity'
  },
  {
    name: 'Total',
    key: 'total'
  },
]
const optionsCategory: Ref<ICategory[]> = ref([])

const modalDetail = ref(false);

const paginate: Ref<IPaginate> = ref({} as IPaginate);

const paginateCategory: Ref<IPaginate> = ref({} as IPaginate)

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
const userId = auth.value.user.id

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
    user_id: userId,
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

const getSummaryByCategory = async (ctx = { per_page: 20, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    year: filterDashboard.filterDate?.year ?? null,
    month: filterDashboard.filterDate?.month + 1 || null,
    type: filterDashboard.type,
    user_id: userId
  };
  const { data } = await TransactionRepository.getSummaryByCategory(params);
  paginateCategory.value = data;
  return data;
};

const getCategory = async (ctx = { per_page: 50, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await CategoryRepository.index(params);
  optionsCategory.value = data.data;
};

const updateCategory = async (category_id: number, name: string, transaction_id: number, source_type: string, amount: number, type_transaction: string, date_operation: string) => {
  const question = await Swal.fire({
    title: "Estas seguro de categorizar esta transaccion?",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    html: `<p>Descripcion: <strong>${name}</strong></p>
          <p>Fecha: <strong>${date_operation}</strong></p>
          <p style='display: inline-block'>Monto: <strong>S/ ${amount}</strong></p> -
          <p style='display: inline-block'>Tipo: <strong>${type_transaction == 'income' ? 'Ingreso' : 'Gasto'}</strong></p>
          
          <i style='display: block; margin: 15px 0'>Esta transaccion es recurrente? <input id="default-checkbox" type="checkbox" value="" class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"></i>`,
    showCancelButton: true,
    confirmButtonText: 'Si',
  })
  if (question.dismiss === Swal.DismissReason.cancel) return;

  const params = {
    category_id: category_id,
    name: name,
    transaction_id: transaction_id,
    source_type: source_type,
    month: filterDashboard.filterDate?.month + 1,
    year: filterDashboard.filterDate?.year,
    is_frequent: (document.getElementById('default-checkbox') as HTMLInputElement).checked
  }
  await TransactionRepository.update(transaction_id, params);
  toast.success("Categoria actualizado exitosamente", {
    timeout: 2000
  });
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const openDetailModal = () => {
  modalDetail.value = true;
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

const titleFrequencyGeneral = (data: string): string[] => {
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