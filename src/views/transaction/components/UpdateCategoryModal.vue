<template>
  <ModalDialog v-if="show" :size="'md'" title="¿Estás seguro de realizar esta acción?" @ok="onConfirm"
    @close="emit('close')" :loading="false">
    <template #body>
      <div v-if="transactionData" class="text-gray-700">
        <p class="mb-1 text-sm">
          ¡No podrás revertir esto!
        </p>
        <div class="bg-gray-50 border p-3 rounded mb-4 text-sm mt-3 border-gray-100 shadow-sm">
          <p>Descripción: <strong>{{ transactionData.name }}</strong></p>
          <p>Fecha: <strong>{{ transactionData.date_operation }}</strong></p>
          <p class="inline-block">Monto: <strong>S/ {{ transactionData.amount }}</strong></p> -
          <p class="inline-block">Tipo: <strong>{{ transactionData.type_transaction === 'income' ? 'Ingreso' : 'Gasto' }}</strong></p>
        </div>

        <div class="flex flex-col gap-4 mt-3">
          <div class="flex justify-between items-center bg-gray-50 p-2 px-3 rounded">
            <span class="text-sm font-medium">¿Es recurrente?</span>
            <div class="flex gap-4">
              <label class="flex items-center gap-1 cursor-pointer">
                <input type="radio" value="yes" v-model="form.recurrent" class="form-radio text-blue-600" />
                <span class="text-sm">Sí</span>
              </label>
              <label class="flex items-center gap-1 cursor-pointer">
                <input type="radio" value="no" v-model="form.recurrent" class="form-radio text-blue-600" />
                <span class="text-sm">No</span>
              </label>
            </div>
          </div>

          <div class="flex flex-col bg-gray-50 p-2 px-3 rounded gap-2">
            <div class="flex justify-between items-center">
              <span class="text-sm font-medium">¿Tuviste algún motivo?</span>
              <div class="flex gap-4">
                <label class="flex items-center gap-1 cursor-pointer">
                  <input type="radio" value="yes" v-model="form.has_reason" class="form-radio text-blue-600" />
                  <span class="text-sm">Sí</span>
                </label>
                <label class="flex items-center gap-1 cursor-pointer">
                  <input type="radio" value="no" v-model="form.has_reason" class="form-radio text-blue-600" />
                  <span class="text-sm">No</span>
                </label>
              </div>
            </div>

            <!-- Select Motivo conditional -->
            <transition name="fade">
              <div v-show="form.has_reason === 'yes'" class="mt-2 text-sm">
                <label class="block font-medium mb-1 text-xs text-gray-500">Selecciona el motivo específico:</label>
                <select v-model="form.tag_id" class="form-select w-full border-gray-300 rounded text-sm text-gray-700" 
                  :class="{'border-red-500 bg-red-50': validationError}">
                  <option :value="null" disabled>Seleccione un motivo</option>
                  <option v-for="tag in tags" :key="tag.id" :value="tag.id">
                    {{ tag.name }}
                  </option>
                </select>
                <span v-if="validationError" class="text-xs text-red-500 block mt-1">
                  Debes seleccionar un motivo obligatoriamente.
                </span>
              </div>
            </transition>
          </div>
        </div>
      </div>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import ModalDialog from "@/components/ModalDialog.vue";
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

const form = ref({
  recurrent: 'no',
  has_reason: 'no',
  tag_id: null as number | null
});

const validationError = ref(false);

watch(() => props.show, (newVal) => {
  if (newVal) {
    form.value = {
      recurrent: 'no',
      has_reason: 'no',
      tag_id: null
    };
    validationError.value = false;
  }
});

watch(() => form.value.has_reason, (newVal) => {
  if (newVal === 'no') {
    validationError.value = false;
  }
});

const onConfirm = () => {
  if (form.value.has_reason === 'yes' && !form.value.tag_id) {
    validationError.value = true;
    return;
  }
  validationError.value = false;

  emit('confirm', {
    reason: form.value.has_reason === 'yes' ? 'with_reason' : 'no_reason',
    tag_id: form.value.tag_id,
    is_frequent: form.value.recurrent === 'yes',
  });
};
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}
</style>
