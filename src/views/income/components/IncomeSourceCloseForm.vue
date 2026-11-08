<template>
  <form class="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40 sm:grid-cols-2"
    @submit.prevent="onSubmit">
    <div>
      <label :for="`close-to-${source.id}`" class="mb-1 block text-xs font-semibold text-gray-600 dark:text-neutral-300">Cerrar al mes</label>
      <input :id="`close-to-${source.id}`" v-model="effective_to" type="month"
        class="form-input min-h-[40px] w-full rounded-xl text-sm" :class="{ 'border-red-500': errors.effective_to }" />
      <p v-if="errors.effective_to" class="mt-1 text-xs text-red-500">{{ errors.effective_to }}</p>
    </div>
    <div class="flex items-end gap-2">
      <button type="submit" class="btn-primary min-h-[40px] flex-1 justify-center text-xs disabled:opacity-50"
        :disabled="closing">
        {{ closing ? 'Cerrando…' : 'Confirmar cierre' }}
      </button>
      <button type="button" class="btn-outline min-h-[40px] flex-1 justify-center text-xs" :disabled="closing"
        @click="emit('cancel')">
        Cancelar
      </button>
    </div>
  </form>
</template>

<script lang="ts" setup>
import axios from 'axios';
import { ref } from 'vue';
import { useField, useForm } from 'vee-validate';
import * as yup from 'yup';
import { useToast } from 'vue-toastification';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import type { IIncomeSource } from '@/interfaces/IIncomeSource';
import { currentMonth, MONTH_PATTERN } from '@/views/income/incomeMonth';

interface ICloseForm {
  effective_to: string;
}

const props = defineProps<{ source: IIncomeSource }>();
const emit = defineEmits<{ saved: []; cancel: [] }>();
const toast = useToast();
const closing = ref(false);

const schema = yup.object({
  effective_to: yup.string().required('El mes es obligatorio').matches(MONTH_PATTERN, 'Mes inválido')
});

const { handleSubmit, errors, setErrors } = useForm<ICloseForm>({
  validationSchema: schema,
  initialValues: {
    effective_to: currentMonth()
  }
});

const { value: effective_to } = useField<string>('effective_to');

const onSubmit = handleSubmit(async (values) => {
  if (closing.value) return;

  closing.value = true;

  try {
    await IncomeSourceRepository.close(props.source.id, values);
    toast.success('Fuente cerrada');
    emit('saved');
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 422) {
      setErrors(error.response.data.errors);
    } else {
      toast.error('No pudimos cerrar la fuente');
    }
  } finally {
    closing.value = false;
  }
});
</script>
