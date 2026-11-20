<template>
  <form class="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-raised p-3 sm:grid-cols-2"
    @submit.prevent="onSubmit">
    <Field label="Nuevo monto" :input-id="`version-amount-${source.id}`" :error="errors.amount">
      <template #default="{ id, describedBy, invalid }">
        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
          v-model.number="amount" type="number" inputmode="decimal" step="0.01"
          class="form-input min-h-10 w-full rounded-xl text-sm" />
      </template>
    </Field>

    <Field label="Vigente desde" :input-id="`version-from-${source.id}`" :error="errors.effective_from">
      <template #default="{ id, describedBy, invalid }">
        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
          v-model="effective_from" type="month"
          class="form-input min-h-10 w-full rounded-xl text-sm" />
      </template>
    </Field>

    <div class="flex gap-2 sm:col-span-2">
      <Button type="submit" class="flex-1" :loading="saving">
        {{ saving ? 'Guardando…' : 'Guardar monto' }}
      </Button>
      <Button variant="outline" class="flex-1" :disabled="saving" @click="emit('cancel')">
        Cancelar
      </Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
import axios from 'axios';
import { ref } from 'vue';
import { useField, useForm } from 'vee-validate';
import * as yup from 'yup';
import { useToast } from 'vue-toastification';
import Button from '@/components/Button.vue';
import Field from '@/components/Field.vue';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import type { IIncomeSource } from '@/interfaces/IIncomeSource';
import { currentMonth, MONTH_PATTERN } from '@/views/income/incomeMonth';

interface IVersionForm {
  amount: number;
  effective_from: string;
}

const props = defineProps<{ source: IIncomeSource }>();
const emit = defineEmits<{ saved: []; cancel: [] }>();
const toast = useToast();
const saving = ref(false);

const versions = props.source.versions;
const lastVersion = versions.length ? versions[versions.length - 1] : null;
const initialAmount = Number(lastVersion?.amount ?? 0);

const schema = yup.object({
  amount: yup.number().typeError('Monto inválido').required('El monto es obligatorio')
    .positive('El monto debe ser mayor a 0').max(9999999999999.99, 'Monto demasiado alto'),
  effective_from: yup.string().required('El mes es obligatorio').matches(MONTH_PATTERN, 'Mes inválido')
});

const { handleSubmit, errors, setErrors } = useForm<IVersionForm>({
  validationSchema: schema,
  initialValues: {
    amount: initialAmount,
    effective_from: currentMonth()
  }
});

const { value: amount } = useField<number>('amount');
const { value: effective_from } = useField<string>('effective_from');

const onSubmit = handleSubmit(async (values) => {
  if (saving.value) return;

  saving.value = true;

  try {
    await IncomeSourceRepository.addVersion(props.source.id, values);
    toast.success('Monto actualizado');
    emit('saved');
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 422) {
      setErrors(error.response.data.errors);
    } else {
      toast.error('No pudimos actualizar el monto');
    }
  } finally {
    saving.value = false;
  }
});
</script>
