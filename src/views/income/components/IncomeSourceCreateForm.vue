<template>
  <form class="card p-5" @submit.prevent="onSubmit">
    <h2 class="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-neutral-400">Agregar fuente</h2>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label for="income-name" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Nombre</label>
        <input id="income-name" v-model="name" type="text" maxlength="120" placeholder="Sueldo, Negocio, Freelance"
          class="form-input min-h-[44px] w-full rounded-xl text-sm" :class="{ 'border-red-500': errors.name }" />
        <p v-if="errors.name" class="mt-1 text-xs text-red-500">{{ errors.name }}</p>
      </div>

      <div>
        <label for="income-kind" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Tipo</label>
        <BaseSelect v-model="kind" :options="kindOptions" input-id="income-kind" class="w-full"
          :invalid="Boolean(errors.kind)" aria-label="Tipo de fuente" />
        <p v-if="errors.kind" class="mt-1 text-xs text-red-500">{{ errors.kind }}</p>
      </div>

      <div>
        <label for="income-amount" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Monto mensual</label>
        <input id="income-amount" v-model.number="amount" type="number" inputmode="decimal" step="0.01"
          placeholder="3416.00" class="form-input min-h-[44px] w-full rounded-xl text-sm tabular-nums"
          :class="{ 'border-red-500': errors.amount }" />
        <p v-if="errors.amount" class="mt-1 text-xs text-red-500">{{ errors.amount }}</p>
      </div>

      <div>
        <label for="income-from" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Vigente desde</label>
        <input id="income-from" v-model="effective_from" type="month"
          class="form-input min-h-[44px] w-full rounded-xl text-sm" :class="{ 'border-red-500': errors.effective_from }" />
        <p v-if="errors.effective_from" class="mt-1 text-xs text-red-500">{{ errors.effective_from }}</p>
      </div>
    </div>

    <button type="submit" class="btn-primary mt-4 min-h-[44px] w-full justify-center text-sm disabled:opacity-50"
      :disabled="saving">
      {{ saving ? 'Guardando…' : 'Agregar fuente' }}
    </button>
  </form>
</template>

<script lang="ts" setup>
import axios from 'axios';
import { ref } from 'vue';
import { useField, useForm } from 'vee-validate';
import * as yup from 'yup';
import { useToast } from 'vue-toastification';
import BaseSelect from '@/components/BaseSelect.vue';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import type { IncomeSourceKind } from '@/interfaces/IIncomeSource';
import { currentMonth, MONTH_PATTERN } from '@/views/income/incomeMonth';

interface ICreateForm {
  name: string;
  kind: IncomeSourceKind;
  amount: number;
  effective_from: string;
}

const emit = defineEmits<{ created: [] }>();
const toast = useToast();
const saving = ref(false);

const kindOptions: { value: IncomeSourceKind; label: string }[] = [
  { value: 'salary', label: 'Sueldo' },
  { value: 'business', label: 'Negocio' },
  { value: 'other', label: 'Otro' }
];

const schema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(120, 'Máximo 120 caracteres'),
  kind: yup.string().oneOf(['salary', 'business', 'other'], 'Tipo inválido').required('El tipo es obligatorio'),
  amount: yup.number().typeError('Monto inválido').required('El monto es obligatorio')
    .positive('El monto debe ser mayor a 0').max(9999999999999.99, 'Monto demasiado alto'),
  effective_from: yup.string().required('El mes es obligatorio').matches(MONTH_PATTERN, 'Mes inválido')
});

const { handleSubmit, errors, setErrors, resetForm } = useForm<ICreateForm>({
  validationSchema: schema,
  initialValues: {
    name: '',
    kind: 'salary',
    amount: 0,
    effective_from: currentMonth()
  }
});

const { value: name } = useField<string>('name');
const { value: kind } = useField<IncomeSourceKind>('kind');
const { value: amount } = useField<number>('amount');
const { value: effective_from } = useField<string>('effective_from');

const onSubmit = handleSubmit(async (values) => {
  if (saving.value) return;

  saving.value = true;

  try {
    await IncomeSourceRepository.store({ ...values, name: values.name.trim() });
    toast.success('Fuente agregada');
    resetForm();
    emit('created');
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 422) {
      setErrors(error.response.data.errors);
    } else {
      toast.error('No pudimos agregar la fuente');
    }
  } finally {
    saving.value = false;
  }
});
</script>
