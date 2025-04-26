<template>
  <div class=" p-5">
    <div>
    </div>
    <div>
      <FilterTransaction v-model="filterDashboard" />
    </div>
    <div class="flex flex-col lg:flex-row">

      <Table class="basis-full w-full lg:basis-8/12" :fields="fields" :fetch-data="getTransaction" ref="tableRef">
        <template #cell(name)="{ row }">
          <div class="flex gap-5">
            <div>

              <span v-if="row.frequency > 1 && row.sub_category.id == null"
                class="bg-orange-100 text-orange-800 text-xs font-medium me-2 px-1.5 py-0.5 rounded-full border border-orange-400 ">
                {{ row.frequency }}
              </span>
              <span>
                {{ row.detail.name }}
              </span>
            </div>
            <div class="flex flex-col gap-2">
              <template v-for="(item, index) in JSON.parse(row.relation)" :key="index">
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
          <div class="flex justify-center">

            <!-- <select v-model="row.sub_category_id"
              @change="updateSubCategory(row.sub_category_id, row.detail.name, row.id)" class="form-input">
              <option v-for="(item, index) in optionsSubcategory" :key="index" :value="item.id">{{ item.name }}
              </option>
            </select> -->
            <v-select class="w-full" :options="optionsSubcategory" label="name" :reduce="option => option.id"
              v-model="row.sub_category_id"
              @update:modelValue="value => updateSubCategory(value, row.detail.name, row.id)" />

            <!-- <pre>{{ row.sub_category_id }}</pre> -->
          </div>
        </template>
        <template #cell(category)="{ row }">
          <span v-if="row.sub_category && row.sub_category.category">{{ row.sub_category.category.name }}</span>
          <span v-else>No Category</span>
        </template>
        <template #cell(type_transaction)="{ row }">
          <div v-if="row.type_transaction == 'income'"
            class="border border-green-600 inline-flex px-2.5 py-0.5 rounded  text-xs bg-green-50">
            <span class="text-green-600 font-medium">Ingreso</span>
          </div>
          <div v-else class="border border-red-600 inline-flex px-2.5 py-0.5 rounded  text-xs bg-red-50">
            <span class="text-red-600 font-medium">Gasto</span>
          </div>
        </template>
      </Table>

      <Table class="basis-full w-full lg:basis-4/12" :fields="fieldsCategory" :fetch-data="getSummaryBySubCategory">

      </Table>

    </div>
  </div>
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import FilterTransaction from "@/views/transaction/components/FilterTransaction.vue";
import { onMounted, ref, watch, type Ref } from "vue";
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

const paginate: Ref<IPaginate> = ref({} as IPaginate);


const paginateSubCategory: Ref<IPaginate> = ref({} as IPaginate)

const filterDashboard = ref({
  filterDate: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() - 1,
  },
  type: null,
  amount: null,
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
  console.log(data.data)
  optionsSubcategory.value = data.data;
};

const updateSubCategory = async (sub_category_id: number, name: string, transaction_id: number) => {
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


  await DetailRepository.updateDetailForName(sub_category_id, name, question.isConfirmed, transaction_id);
  toast.success("Sub Category update success full", {
    timeout: 2000
  });
  getTransaction({ per_page: paginate.value.per_page, page: paginate.value.current_page })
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

// Referencia a la tabla
const tableRef = ref(null);

watch(filterDashboard, async () => {
  // getTransaction()
  if (tableRef.value) {
    tableRef.value.refresh();
  }
  getSummaryBySubCategory()
}, {
  deep: true
})



onMounted(() => {
  getTransaction();
  getSubCategory();
  getSummaryBySubCategory()
});
</script>