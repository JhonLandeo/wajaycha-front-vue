<template>
  <div class="relative overflow-x-auto sm:rounded-lg p-5">
    <!-- Header -->
    <div class="flex items-center mb-3">
      <slot class="w-10/12" name="header"></slot>
      <div class="w-2/12 justify-end ml-auto flex">
        <button class="btn-primary" @click="refresh()" :disabled="loading">
          <v-icon v-if="!loading" name="hi-refresh" />
          <span v-else class="animate-spin">...</span>
        </button>
      </div>
    </div>

    <!-- Tabla -->
    <div style="max-height: 63vh; height: 63vh;; overflow-y: auto;" class="shadow-lg bg-white rounded-md">

      <table class="w-full border-collapse text-sm text-left text-gray-500">
        <thead class="text-xs text-gray-700 uppercase bg-primary" style="position: sticky; top: 0;">
          <tr>
            <th scope="col" class="px-6 py-3 font-medium" :class="field.class" v-for="(field, index) in fields" :key="index">
              {{ field.name }}
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr>
              <td :colspan="fields.length" class="text-center p-10">Cargando...</td>
            </tr>
          </template>
          <template v-else-if="data.data.length">
            <template v-for="(item, rowIndex) in data.data" :key="rowIndex">
              <tr class="bg-white border-b hover:bg-gray-50">
                <td class="px-6 py-4" v-for="(field, colIndex) in fields" :key="colIndex"
                  :style="[showDetails && field.key === 'details' ? { width: '10px' } : null]" :class="field.class">
                  <template v-if="$slots[`cell(${field.key})`]">
                    <slot :name="`cell(${field.key})`" :row="item" :field="field" :value="item[field.key]"></slot>
                  </template>
                  <template v-else>
                    <template v-if="showDetails && field.key === 'details'">
                      <div class="inline-flex">

                        <v-icon name="bi-chevron-down" fill="black"
                          class="cursor-pointer transition-transform duration-300"
                          :class="{ 'rotate-180': openRow === rowIndex }" @click="toggleAccordion(rowIndex)" />
                      </div>

                    </template>
                    {{ item[field.key] }}
                  </template>
                </td>
              </tr>
              <transition name="fade">
                <tr v-if="openRow === rowIndex" class="bg-white">
                  <td class="" style="vertical-align: top;" v-for="(field, colIndex) in fields" :key="colIndex">
                    <template v-if="$slots[`cell(${field.key})`]">
                      <table class="w-full">
                        <tr class="bg-white border-b border-gray-400 hover:bg-gray-50"
                          v-for="(subItem, index) in item.child_transactions" :key="index">
                          <td style="height: 50px;" class="px-8">
                            <slot :name="`cell(${field.key})`" :row="subItem" :field="field"
                              :value="subItem[field.key]">
                            </slot>
                          </td>
                        </tr>
                      </table>

                    </template>
                    <template v-else>
                      <table class="w-full">
                        <tr class="bg-white border-b border-gray-400 hover:bg-gray-50"
                          v-for="(subItem, index) in item.child_transactions" :key="index">
                          <td style="height: 50px;">
                            {{ subItem[field.key] }}
                          </td>
                        </tr>
                      </table>

                    </template>
                  </td>
                </tr>
              </transition>

            </template>
          </template>
          <template v-else>
            <tr>
              <td :colspan="fields.length" class="text-center p-10">No hay datos disponibles.</td>
            </tr>
          </template>
        </tbody>

      </table>
    </div>
    <!-- Paginación -->
    <nav class="flex items-center justify-between p-4 w-full overflow-x-aut mt-5" aria-label="Table navigation" v-if="data.total > 0">
      <span class="text-sm font-normal text-gray-500">
        Mostrando <span class="font-semibold text-gray-900">{{ data.from }}-{{ data.to }}</span> de
        <span class="font-semibold text-gray-900">{{ data.total }}</span>
      </span>
      <ul class="inline-flex text-sm h-8">
        <button class="btn-primary mr-1" @click.prevent="changePage(1)"><v-icon name="md-skipprevious-sharp" /></button>
        <button class="btn-primary mr-1" :disabled="data.current_page === 1"
          @click.prevent="changePage(data.current_page - 1)"><span>&lt;</span></button>
        <li v-for="(item, index) in paginationPages" :key="index">
          <template v-if="item === '...'">
            <span class="px-3 h-8 leading-tight text-gray-500">...</span>
          </template>
          <template v-else>
            <button @click.prevent="changePage(Number(item))" :class="[
              item === data.current_page
                ? 'text-gray-900 bg-primary'
                : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700',
              'flex items-center justify-center px-3 h-8 leading-tight'
            ]">
              {{ item }}
            </button>
          </template>
        </li>

        <button :disabled="data.current_page === data.last_page" class="btn-primary ml-1"
          @click.prevent="changePage(data.current_page + 1)"><span>&gt;</span></button>
        <button class="btn-primary ml-1" @click.prevent="changePage(data.last_page)"><v-icon
            name="md-skipnext-sharp" /></button>
      </ul>
    </nav>
  </div>
</template>

<script lang="ts" setup>
import { computed, watch } from "vue";
import { ref, onMounted, defineExpose } from "vue";

export interface Field {
  key: string;
  name: string;
  class?: string;
}

interface Data {
  current_page: number;
  data: any[];
  total: number;
  per_page: number;
  last_page: number;
  from: number;
  to: number;
}

const props = defineProps({
  fields: {
    type: Array as () => Field[],
    required: true,
  },
  fetchData: {
    type: Function,
    required: true,
  },
  showDetails: {
    type: Boolean,
    required: false,
    default: false
  },
});

const data = ref<Data>({
  from: 1,
  to: 0,
  current_page: 1,
  data: [],
  total: 0,
  per_page: 10,
  last_page: 1,
});

const loading = ref(false);

const loadData = async (page = 1, per_page = 10) => {
  loading.value = true;
  try {
    const response = await props.fetchData({ page, per_page });
    data.value = response;
  } catch (error) {
    console.error("Error al cargar datos", error);
  }
  loading.value = false;
};

const openRow = ref<number | null>(null);

const toggleAccordion = (index: number) => {
  openRow.value = openRow.value === index ? null : index;
};

const paginationPages = computed(() => {
  const pages = [];
  const total = data.value.last_page;
  const current = data.value.current_page;

  if (total <= 15) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    for (let i = 1; i <= 5; i++) pages.push(i);

    if (current > 5 && current < total - 4) {
      pages.push('...');
      pages.push(current);
      pages.push('...');
    } else if (current >= total - 4) {
      pages.push('...');
    } else if (current <= 6) {
      pages.push('...');
    }

    // Últimos 5
    for (let i = total - 4; i <= total; i++) pages.push(i);
  }

  // Elimina duplicados (por si el current está dentro de los primeros/últimos 5)
  return [...new Set(pages)];
});


onMounted(() => {
  loadData();
});

watch(() => props.showDetails, (newVal) => {
  if (newVal && !props.fields.some((field) => field.key === 'details')) {
    props.fields.unshift({
      key: 'details',
      name: ''
    });
  }
  if (!newVal && props.fields.some((field) => field.key === 'details')) {
    props.fields.splice(0, 1);
  }
});


const refresh = () => {
  loadData(data.value.current_page, data.value.per_page);
};

defineExpose({ refresh });

const changePage = (page: number) => {
  if (!loading.value) {
    loadData(page, data.value.per_page);
  }
};
</script>
<style>
thead tr :first-child {
  border-top-left-radius: 10px;
  border-bottom-left-radius: 10px;
}

thead tr :last-child {
  border-top-right-radius: 10px;
  border-bottom-right-radius: 10px;
}
</style>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
