<template>
  <div class="relative overflow-x-auto shadow-md sm:rounded-lg p-5">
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
    <table class="w-full border-collapse text-sm text-left text-gray-500">
      <thead class="text-xs text-gray-700 uppercase bg-primary">
        <tr>
          <th scope="col" class="px-6 py-3 font-medium" v-for="(field, index) in fields" :key="index">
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
          <tr class="bg-white border-b hover:bg-gray-50" v-for="(item, rowIndex) in data.data" :key="rowIndex">
            <td class="px-6 py-4" v-for="(field, colIndex) in fields" :key="colIndex">
              <template v-if="$slots[`cell(${field.key})`]">
                <slot :name="`cell(${field.key})`" :row="item" :field="field" :value="item[field.key]"></slot>
              </template>
              <template v-else>
                {{ item[field.key] }}
              </template>
            </td>
          </tr>
        </template>
        <tr v-else>
          <td :colspan="fields.length" class="text-center p-10">No hay datos disponibles</td>
        </tr>
      </tbody>
    </table>

    <!-- Paginación -->
    <nav class="flex items-center justify-between pt-4" aria-label="Table navigation" v-if="data.total > 0">
      <span class="text-sm font-normal text-gray-500">
        Mostrando <span class="font-semibold text-gray-900">{{ data.from }}-{{ data.to }}</span> de
        <span class="font-semibold text-gray-900">{{ data.total }}</span>
      </span>
      <ul class="inline-flex text-sm h-8">
        <li v-for="page in data.last_page" :key="page">
          <button @click.prevent="changePage(page)" :class="[
            page === data.current_page ? 'border-blue-500 text-gray-900 bg-primary' : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700',
            'flex items-center justify-center px-3 h-8 leading-tight'
          ]">
            {{ page }}
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, defineExpose } from "vue";

interface Field {
  key: string; // Clave del campo (debe coincidir con las propiedades de los objetos en `data`)
  name: string; // Nombre que se mostrará en la cabecera de la tabla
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
    type: Function, // Recibimos la función de carga de datos como prop
    required: true,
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

onMounted(() => {
  loadData();
});

const refresh = () => {
  loadData(data.value.current_page, data.value.per_page);
};

// Exponer la función refresh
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
