<template>
  <div class="relative overflow-x-auto shadow-md sm:rounded-lg p-5">
    <table class="w-full border-collapse text-sm text-left rtl:text-right text-gray-500 ">
      <thead class="text-xs text-gray-700  uppercase bg-primary   ">
        <tr>
          <th scope="col" class="px-6 py-3 font-medium" v-for="(field, index) in fields" :key="index">
            {{ field.name }}
          </th>
        </tr>
      </thead>
      <tbody>
        <template v-if="paginate.data && paginate.data.length != 0">

          <tr class="bg-white border-b   hover:bg-gray-50 dark:hover:bg-gray-600"
            v-for="(item, rowIndex) in paginate.data" :key="rowIndex">
            <td class="px-6 py-4" v-for="(field, colIndex) in fields" :key="colIndex">
              <template v-if="$slots[`cell(${field.key})`]">
                <slot :name="`cell(${field.key})`" :row="item" :field="field" :value="item[field.key]"
                  :rowIndex="rowIndex" :colIndex="colIndex"></slot>
              </template>
              <template v-else>
                {{ item[field.key] }}
              </template>
            </td>
          </tr>
        </template>
        <tr v-else>
          <td :colspan="fields.length" class="text-center p-40">No hay data disponible</td>
        </tr>
      </tbody>

    </table>
    <nav class="flex items-center flex-column flex-wrap md:flex-row justify-between pt-4" aria-label="Table navigation">
      <span class="text-sm font-normal text-gray-500  mb-4 md:mb-0 block w-full md:inline md:w-auto">Showing
        <span class="font-semibold text-gray-900">{{ paginate.from }}-{{ paginate.to }}</span>
        of
        <span class="font-semibold text-gray-900">{{
          paginate.total
        }}</span></span>
      <ul class="inline-flex -space-x-px rtl:space-x-reverse text-sm h-8">
        <li v-for="(link, index) in paginate.links" :key="index">
          <button @click.prevent="$emit('change-paginate', { page: convertPaginate(link.label), per_page: 10 })"
            :disabled="disabledPaginate(link.label) || link.active" :class="[
              link.active ? 'border-blue-500 text-gray-900 bg-primary ' : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700',
              'flex items-center justify-center px-3 h-8 leading-tight'
            ]" v-html="link.label">

          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>
<script lang="ts" setup>
import type { IFields } from "@/interfaces/IFields";
const props = defineProps({
  fields: {
    type: Array as () => IFields[],
    default: () => [],
  },
  paginate: {
    type: Object,
    default: () => ({
      current_page: 0,
      data: [],
      first_page_url: "",
      from: 0,
      last_page: 0,
      last_page_url: "",
      links: [],
      next_page_url: "",
      path: "",
      per_page: 0,
      prev_page_url: null,
      to: 0,
      total: 0,
    }),
  },
});
defineEmits(["change-paginate"])


const convertPaginate = (value: number | string) => {
  if (value == '&laquo; Previous') {
    return props.paginate.current_page -= 1
  } else if (value == 'Next &raquo;') {
    return props.paginate.current_page += 1
  }
  return value
}
const disabledPaginate = (value: string | number) => {
  const itemPaginate: { [key: string]: boolean } = {
    '&laquo; Previous': props.paginate.current_page <= 1,
    'Next &raquo;': props.paginate.current_page >= props.paginate.last_page,
  }

  return itemPaginate[String(value)]
}

</script>
<style scoped>



thead th:first-child {
  border-top-left-radius: 30px;

}

thead th:last-child {
  border-top-right-radius: 30px;
 
}
</style>