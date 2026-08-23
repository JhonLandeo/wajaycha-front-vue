<template>
  <!--
    Hoja inferior y no modal: esto llega DESPUÉS de que el usuario ya eligió la
    categoría en la tabla. Interrumpe, no lo pidió él, y dura dos toques. Que
    deje ver la fila de atrás es parte de la respuesta — el usuario tiene que
    poder comprobar sobre qué movimiento está contestando.
  -->
  <BaseBottomSheet
    v-if="show"
    title="Categoría actualizada"
    description="Dos datos opcionales para que los reportes te sirvan mejor."
    @close="onDismiss">
    <div v-if="transactionData" class="space-y-4">
      <div class="rounded-xl bg-gray-50 p-3 text-sm dark:bg-neutral-900/60">
        <p class="font-medium text-gray-900 dark:text-neutral-100">{{ transactionData.name }}</p>
        <p class="mt-1 text-gray-500 dark:text-neutral-400">
          {{ transactionData.date_operation }} · S/ {{ transactionData.amount }} ·
          {{ transactionData.type_transaction === 'income' ? 'Ingreso' : 'Gasto' }}
        </p>
      </div>

      <!--
        El texto va por la prop `label` y no en un `<span>` al lado: `BaseSwitch`
        esconde su `<input>` con `sr-only` dentro de un `<label>`, así que sin
        esa prop la casilla queda SIN nombre accesible y un lector de pantalla
        anuncia «casilla, no marcada» y nada más.
      -->
      <BaseSwitch v-model="isFrequent" label="¿Se repite todos los meses?" />

      <div v-if="tags.length">
        <!--
          Fichas y no un `<select>`: el desplegable nativo abre una capa del
          sistema ENCIMA de la hoja, y apilar capas en 360px desorienta. Una
          ficha es un toque, se ve entera y entra en el objetivo táctil.

          Además reemplaza al par «¿tuviste motivo? sí/no» más el desplegable
          condicional: el motivo O está elegido O no está, y con eso desaparece
          la validación que obligaba a elegir uno tras haber dicho que sí.
        -->
        <p :id="reasonLabelId" class="mb-2 text-sm font-medium text-gray-900 dark:text-neutral-100">
          ¿Hubo algún motivo?
        </p>
        <div class="flex flex-wrap gap-2" role="group" :aria-labelledby="reasonLabelId">
          <button
            v-for="tag in tags"
            :key="tag.id"
            type="button"
            :aria-pressed="tagId === tag.id"
            class="min-h-[44px] rounded-full border px-4 text-sm transition-colors"
            :class="tagId === tag.id
              ? 'border-primaryDeep bg-primaryDeep text-white'
              : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-700'"
            @click="toggleTag(tag.id)">
            {{ tag.name }}
          </button>
        </div>
      </div>
    </div>

    <template #actions>
      <button
        type="button"
        class="min-h-[44px] w-full rounded-lg bg-primaryDeep px-5 text-sm font-medium text-white hover:bg-primaryDarker focus:outline-none focus:ring-4 focus:ring-primary/40"
        @click="onSubmit">
        Listo
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script setup lang="ts">
import { ref, useId, watch } from 'vue';
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import BaseSwitch from "@/components/BaseSwitch.vue";
import type { ITag } from "@/interfaces/ITag";

interface IUpdateCategoryPayload {
  category_id: number;
  name: string;
  transaction_id: number;
  source_type: string;
  amount: number;
  type_transaction: string;
  date_operation: string;
}

const props = defineProps<{
  show: boolean;
  transactionData?: IUpdateCategoryPayload | null;
  tags: ITag[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm', payload: { reason: string, tag_id: number | null, is_frequent: boolean }): void;
}>();

const reasonLabelId = useId();

const isFrequent = ref(false);
const tagId = ref<number | null>(null);

watch(() => props.show, (open) => {
  if (!open) return;
  isFrequent.value = false;
  tagId.value = null;
});

/** Volver a tocar la ficha elegida la desmarca: es la única forma de retractarse. */
const toggleTag = (id: number) => {
  tagId.value = tagId.value === id ? null : id;
};

const confirm = () => {
  emit('confirm', {
    reason: tagId.value === null ? 'no_reason' : 'with_reason',
    tag_id: tagId.value,
    is_frequent: isFrequent.value,
  });
};

const onSubmit = () => confirm();

/**
 * Cerrar la hoja también guarda, y a propósito.
 *
 * El cambio de categoría ya ocurrió: `v-model="row.category_id"` en la tabla
 * mutó la fila en cuanto el usuario eligió. Antes, cerrar sin confirmar dejaba
 * la fila mostrando la categoría nueva mientras la API seguía con la vieja —
 * la pantalla mentía hasta el próximo refresco.
 *
 * De las dos salidas posibles —revertir la fila o guardar igual— esta respeta
 * lo que el usuario pidió: elegir la categoría fue deliberado; las dos
 * preguntas las agregamos nosotros y son opcionales.
 */
const onDismiss = () => {
  confirm();
  emit('close');
};
</script>
