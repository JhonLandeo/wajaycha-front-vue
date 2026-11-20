<template>
  <form class="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-raised p-3 sm:grid-cols-2"
    @submit.prevent="onSubmit">
    <Field label="Cerrar al mes" :input-id="`close-to-${source.id}`" :error="errors.effective_to">
      <template #default="{ id, describedBy, invalid }">
        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
          v-model="effective_to" type="month"
          class="form-input min-h-10 w-full rounded-xl text-sm" />
      </template>
    </Field>

    <div class="flex items-end gap-2">
      <Button type="submit" class="flex-1" :loading="closing">
        {{ closing ? 'Cerrando…' : 'Confirmar cierre' }}
      </Button>
      <Button variant="outline" class="flex-1" :disabled="closing" @click="emit('cancel')">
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
