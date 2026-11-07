<template>
  <BaseBottomSheet :title="transaction.detail_name" :description="subtitle" @close="emit('close')">
    <div class="pb-2">
      <label :for="selectId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
        Categoría
      </label>
      <!--
        El selector vive acá y no en la fila a propósito. Categorizar es el
        trabajo real de esta pantalla, así que merece ancho completo y una
        etiqueta; embutido en una fila de 56 px sería un combo de 90 px al lado
        del monto, y elegir entre 59 categorías ahí es una lotería.
      -->
      <v-select
        :input-id="selectId"
        class="w-full"
        :options="categories"
        label="name"
        :reduce="(option: ICategory) => option.id"
        :filter-by="filterOptionByName"
        :model-value="transaction.category_id"
        @update:modelValue="onCategoryChange" />
    </div>

    <template #actions>
      <template v-if="transaction.is_manual">
        <button
          type="button"
          class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold"
          @click="emit('edit')">
          Editar movimiento
        </button>
        <button
          type="button"
          class="min-h-[44px] w-full rounded-xl border border-red-200 text-sm font-bold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-500 dark:hover:bg-red-900/20"
          @click="emit('delete')">
          Eliminar movimiento
        </button>
      </template>
      <!--
        Un movimiento importado del banco no se edita ni se borra: es un hecho,
        no una anotación. Decirlo vale más que mostrar dos botones apagados que
        no explican por qué no responden.
      -->
      <p v-else class="text-center text-xs text-gray-500 dark:text-neutral-400">
        Este movimiento vino de tu banco. Solo se puede cambiar su categoría.
      </p>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, useId } from "vue";
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import type { ICategory } from "@/interfaces/ICategory";
import type { ITransaction } from "@/interfaces/ITransaction";
import { formatCurrency, formatShortDate } from "@/utils/formatters";
import { filterOptionByName } from "@/utils/search";

const props = defineProps<{
  transaction: ITransaction;
  categories: ICategory[];
}>();

const emit = defineEmits<{
  close: [];
  edit: [];
  delete: [];
  "update-category": [categoryId: number];
}>();

const selectId = useId();

const subtitle = computed(() => {
  const isIncome = props.transaction.type_transaction === "income";
  const amount = formatCurrency(Math.abs(Number(props.transaction.amount)));
  return `${isIncome ? "+" : "-"}${amount} · ${formatShortDate(props.transaction.date_operation)}`;
});

/**
 * `v-select` emite `null` al limpiar la selección. Descategorizar no es un
 * flujo que exista —`updateCategory` pide un `category_id`— así que se ignora
 * en vez de mandar un `null` que el backend rechaza.
 */
const onCategoryChange = (value: number | null) => {
  if (value === null || value === undefined) return;
  emit("update-category", value);
};
</script>
