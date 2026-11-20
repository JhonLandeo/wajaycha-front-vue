<template>
  <!--
    Hoja inferior y no modal: confirma la categoría elegida y suma dos datos
    opcionales. Cerrar sin tocar «Listo» cancela el cambio.
  -->
  <BaseBottomSheet
    v-if="show"
    title="Categoría seleccionada"
    description="Confirma con Listo para guardarla. Si cierras, no se aplica."
    @close="onDismiss">
    <div v-if="transactionData" class="space-y-4">
      <div class="rounded-xl bg-surface-raised p-3 text-sm">
        <p class="font-medium text-ink">{{ transactionData.name }}</p>
        <p class="mt-1 text-ink-muted">
          {{ transactionData.date_operation }} · S/ {{ transactionData.amount }} ·
          {{ transactionData.type_transaction === 'income' ? 'Ingreso' : 'Gasto' }}
        </p>
        <p v-if="transactionData.category_name" class="mt-2 text-sm font-semibold text-action-strong">
          {{ transactionData.category_name }}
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
        -->
        <p :id="reasonLabelId" class="mb-2 text-sm font-medium text-ink">
          ¿Hubo algún motivo?
        </p>
        <div class="flex flex-wrap gap-2" role="group" :aria-labelledby="reasonLabelId">
          <Button
            v-for="tag in tags"
            :key="tag.id"
            :variant="tagId === tag.id ? 'primary' : 'outline'"
            size="sm"
            class="rounded-full"
            :pressed="tagId === tag.id"
            @click="toggleTag(tag.id)">
            {{ tag.name }}
          </Button>
        </div>
      </div>
    </div>

    <template #actions>
      <Button block @click="onSubmit">
        Listo
      </Button>
    </template>
  </BaseBottomSheet>
</template>

<script setup lang="ts">
import { ref, useId, watch } from 'vue';
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import BaseSwitch from "@/components/BaseSwitch.vue";
import Button from "@/components/Button.vue";
import type { ITag } from "@/interfaces/ITag";
import type { IUpdateCategoryPayload } from "@/interfaces/ITransaction";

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
 * Cerrar cancela. La categoría se guarda recién al tocar «Listo», y la fila no
 * se muta al elegir, así que no hay nada que revertir.
 */
const onDismiss = () => {
  emit('close');
};
</script>
