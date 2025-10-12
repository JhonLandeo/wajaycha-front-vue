<template>
  <div class=" p-5">
    <div>
    </div>
    <div>
      <FilterTransaction v-model="filterDashboard" />
    </div>
    <div>
      <button @click="openDetailModal" class="btn btn-primary">Transacciones frecuentes</button>
    </div>
    <div class="flex flex-col lg:flex-row">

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
              <span v-if="row.frequency > 1 && row.sub_category.id == null"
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
                  <span v-tooltip="`${titleYape(item)}`">{{
                    item.type_transaction == 'expense' ? item.destination : item.origin }}</span>
                </div>
              </template>
            </div>
          </div>
        </template>
        <template #cell(sub_category)="{ row }">
          <div class="justify-center" style="width: 100%;">
            <v-select
              class="w-full"
              :options="optionsSubcategory"
              label="name"
              :reduce="(option: ISubcategory) => option.id"
              v-model="row.sub_category_id"
              @update:modelValue="(value: number) => updateSubCategory(value, row.detail_name, row.id, row.source_type)"
            />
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

      <!-- <Table class="basis-full w-full lg:basis-4/12" :fields="fieldsCategory" :fetch-data="getSummaryBySubCategory">
      </Table> -->

    </div>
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
import SubCategoryRepository from "@/repositories/SubCategoryRepository";
import DetailRepository from "@/repositories/DetailRepository";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";
import Swal from 'sweetalert2';
import type { ISubcategory } from "../sub-category/interfaces/ISubcategory";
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
    name: "Sub categoria",
    key: "sub_category",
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
const optionsSubcategory: Ref<ISubcategory[]> = ref([])

const modalDetail = ref(false);

const paginate: Ref<IPaginate> = ref({} as IPaginate);

const paginateSubCategory: Ref<IPaginate> = ref({} as IPaginate)

const filterDashboard = ref({
  filterDate: {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
  },
  type: null,
  amount: '0.00',
  search: null,
  subcategory: null,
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
    year: filterDashboard.value.filterDate?.year ?? null,
    month: filterDashboard.value.filterDate?.month + 1 || null,
    type: filterDashboard.value.type,
    amount: filterDashboard.value.amount,
    search: filterDashboard.value.search,
    sub_category: filterDashboard.value.subcategory,
    user_id: userId,
    recurring: filterDashboard.value.recurring,
    weekend: filterDashboard.value.weekend,
    workday: filterDashboard.value.workday
  };
  const { data } = await TransactionRepository.index(params);
  data.data.forEach((transaction: any) => {
    if (!transaction.sub_category) {
      transaction.sub_category = { id: null };
    }
  });
  paginate.value = data;
  return data;
};

const getSummaryBySubCategory = async (ctx = { per_page: 20, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    year: filterDashboard.value.filterDate?.year ?? null,
    month: filterDashboard.value.filterDate?.month + 1 || null,
    type: filterDashboard.value.type,
    user_id: userId
  };
  const { data } = await TransactionRepository.getSummaryBySubCategory(params);
  paginateSubCategory.value = data;
  return data;
};

const getSubCategory = async (ctx = { per_page: 50, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await SubCategoryRepository.index(params);
  optionsSubcategory.value = data.data;
};

const updateSubCategory = async (sub_category_id: number, name: string, transaction_id: number, source_type: string) => {
  const question = await Swal.fire({
    title: "Estas seguro de actualizar todas las subcategorias correspondientes a este nombre?",
    text: "You won't be able to revert this!",
    icon: "warning",
    showCancelButton: true,
    showDenyButton: true,
    confirmButtonText: 'Si, todos',
    denyButtonText: 'Solo el actual'
  })
  if (question.dismiss === Swal.DismissReason.cancel) return;

  const params = {
    sub_category_id: sub_category_id,
    name: name,
    transaction_id: transaction_id,
    source_type: source_type,
    month: filterDashboard.value.filterDate?.month + 1,
    year: filterDashboard.value.filterDate?.year,
    isUpdateAll: question.isConfirmed
  }
  await DetailRepository.updateDetailForName(params);
  toast.success("Sub Category update success full", {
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

import type TablePaginate from "@/components/TablePaginate.vue";
import type { ComponentPublicInstance } from "vue";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

watch(
  () => ({ ...filterDashboard }),
  async (newVal, oldVal) => {
    if (tableRef.value && newVal != oldVal) {
      tableRef.value.refresh();
    }
  },
  {
    immediate: true
  }
);


onMounted(() => {
  getSubCategory();
});
</script>