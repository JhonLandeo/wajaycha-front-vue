<template>
  <div class=" p-5">
    <div>
      <FilterTransaction v-model="filterDashboard" />
    </div>
    <div>
      <Table :fields="fields" :paginate="paginate" @change-paginate="getTransaction">
        <template #cell(name)="{ row }">
          <div class="flex gap-5">
            <span>

              {{ row.detail.name }}
            </span>
            <div>
              <!-- <ul>
                <li v-for="(item, index) in JSON.parse(row.relation)" :key="index">{{ item.destination }}</li>
              </ul> -->
              <span v-for="(item, index) in JSON.parse(row.relation)" :key="index"
                class="bg-purple-100 text-purple-800 text-xs font-medium me-2 px-2.5 py-0.5 rounded dark:bg-gray-700 dark:text-purple-400 border border-purple-400">{{
                  item.type_transaction == 'expense' ? item.destination : item.origin }}</span>


              <!-- {{ row.relation }} -->
            </div>
          </div>
        </template>
        <template #cell(sub_category)="{ row }">
          <div class="flex justify-center">
            <select v-model="row.sub_category.id" @change="updateSubCategory(row.sub_category.id, row.detail.name)"
              class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block  p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
              <option v-for="(item, index) in optionsSubcategory" :key="index" :value="item.id">{{ item.name }}</option>
            </select>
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

    </div>
  </div>
</template>m
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import FilterTransaction from "@/views/transaction/components/FilterTransaction.vue";
import { onMounted, ref, watch } from "vue";
import TransactionRepository from "@/repositories/TransactionRepository";
import SubCategoryRepository from "@/repositories/SubCategoryRepository";
import DetailRepository from "@/repositories/DetailRepository";
import { useToast } from "vue-toastification";
const toast = useToast();

const fields = [
  {
    name: "ID",
    key: "id",
  },
  {
    name: "Name",
    key: "name",
  },
  {
    name: "Amount",
    key: "amount",
  },
  {
    name: "Date Operation",
    key: "date_operation",
  },
  // {
  //   name: "Created at",
  //   key: "created_at",
  // },
  {
    name: "Type transaction",
    key: "type_transaction",
  },
  {
    name: "SubCategory",
    key: "sub_category",
  },
  {
    name: "Category",
    key: "category",
  },
];
const optionsSubcategory = ref([])

const paginate = ref({});

const filterDashboard = ref({
  filterDate: {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
  },
  type: null
})

const getTransaction = async (ctx = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    year: filterDashboard.value.filterDate.year,
    month: filterDashboard.value.filterDate.month + 1,
    type: filterDashboard.value.type
  };
  const { data } = await TransactionRepository.index(params);
  // Asegúrate de que row.sub_category sea un objeto válido (con id=null si no existe)
  data.data.forEach((transaction: any) => {
    if (!transaction.sub_category) {
      transaction.sub_category = { id: null }; // Si sub_category es null, inicializa un objeto vacío
    }
  });
  paginate.value = data;
};

const getSubCategory = async (ctx = { per_page: 50, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await SubCategoryRepository.index(params);
  optionsSubcategory.value = data.data;
};

const updateSubCategory = async (id: number, name: string) => {
  await DetailRepository.updateDetailForName(id, name);
  toast.success("Sub Category update success full", {
    timeout: 2000
  });
  console.log(paginate)
  getSubCategory()
}

watch(filterDashboard, () => {
  getTransaction()
}, {
  deep: true
})



onMounted(() => {
  getTransaction();
  getSubCategory();
});
</script>