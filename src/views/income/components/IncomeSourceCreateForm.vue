<template>
  <Card as="form" padding="none" class="p-5" @submit.prevent="onSubmit">
    <h2 class="text-sm font-bold uppercase tracking-wider text-ink-muted">Agregar fuente</h2>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Nombre" :error="errors.name">
        <template #default="{ id, describedBy, invalid }">
          <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
            v-model="name" type="text" maxlength="120" placeholder="Sueldo, Negocio, Freelance"
            class="form-input min-h-11 w-full rounded-xl text-sm" />
        </template>
      </Field>

      <Field label="Tipo" :error="errors.kind">
        <template #default="{ id, invalid }">
          <BaseSelect v-model="kind" :options="kindOptions" :input-id="id" class="w-full"
            :invalid="invalid" aria-label="Tipo de fuente" />
        </template>
      </Field>

      <Field label="Monto mensual" :error="errors.amount">
        <template #default="{ id, describedBy, invalid }">
          <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
            v-model.number="amount" type="number" inputmode="decimal" step="0.01" placeholder="3416.00"
            class="form-input min-h-11 w-full rounded-xl text-sm tabular-nums" />
        </template>
      </Field>

      <Field label="Vigente desde" :error="errors.effective_from">
        <template #default="{ id, describedBy, invalid }">
          <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
            v-model="effective_from" type="month"
            class="form-input min-h-11 w-full rounded-xl text-sm" />
        </template>
      </Field>
    </div>

    <Button type="submit" block class="mt-4" :loading="saving">
      {{ saving ? 'Guardando…' : 'Agregar fuente' }}
    </Button>
  </Card>
</template>

<script lang="ts" setup>
import axios from 'axios';
import { ref } from 'vue';
import { useField, useForm } from 'vee-validate';
import * as yup from 'yup';
import { useToast } from 'vue-toastification';
import BaseSelect from '@/components/BaseSelect.vue';
import Button from '@/components/Button.vue';
import Card from '@/components/Card.vue';
import Field from '@/components/Field.vue';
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
