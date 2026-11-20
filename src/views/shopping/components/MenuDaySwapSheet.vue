<template>
  <BaseBottomSheet title="Intercambiar días" description="Mueve el plan completo de un día a otro."
    @close="emit('close')">
    <div class="space-y-4 pb-2">
      <p class="rounded-xl bg-warning/10 p-3 text-xs font-semibold text-warning">
        Solo se pueden intercambiar días pendientes. Si hay comidas cocinadas, saltadas o sobras, el cambio se rechaza.
      </p>

      <Field label="Primer día">
        <template #default="{ id }">
          <select :id="id" v-model="dateA" class="form-input mt-2 min-h-11 w-full rounded-xl text-sm">
            <option v-for="day in days" :key="day.date" :value="day.date">{{ day.label }} {{ day.shortDate }}</option>
          </select>
        </template>
      </Field>

      <Field label="Segundo día">
        <template #default="{ id }">
          <select :id="id" v-model="dateB" class="form-input mt-2 min-h-11 w-full rounded-xl text-sm">
            <option v-for="day in days" :key="day.date" :value="day.date">{{ day.label }} {{ day.shortDate }}</option>
          </select>
        </template>
      </Field>

      <p v-if="dateA === dateB" class="text-xs font-semibold text-warning">
        Elige dos días distintos.
      </p>
      <p v-if="error" role="alert" class="text-xs font-semibold text-danger">{{ error }}</p>
    </div>

    <template #actions>
      <Button type="button" class="min-h-11 w-full rounded-xl text-sm font-bold disabled:opacity-50" :disabled="saving || dateA === dateB || dateA === '' || dateB === ''" @click="emit('swap', dateA, dateB)">
        {{ saving ? 'Intercambiando…' : 'Intercambiar días' }}
      </Button>
      <Button variant="outline" type="button" class="min-h-11 w-full rounded-xl text-sm font-bold" @click="emit('close')">
        Cancelar
      </Button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import Field from '@/components/Field.vue';
import Button from "@/components/Button.vue";

const props = defineProps<{
  days: { date: string; label: string; shortDate: string }[];
  initialDate: string;
  saving: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'swap', dateA: string, dateB: string): void;
}>();

const first = props.days.find((day) => day.date === props.initialDate) ?? props.days[0];
const dateA = ref(first?.date ?? '');
const dateB = ref(props.days.find((day) => day.date !== dateA.value)?.date ?? '');
</script>
