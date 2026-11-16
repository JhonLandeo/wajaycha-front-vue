<template>
  <BaseBottomSheet title="Intercambiar días" description="Mueve el plan completo de un día a otro."
    @close="emit('close')">
    <div class="space-y-4 pb-2">
      <p class="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
        Solo se pueden intercambiar días pendientes. Si hay comidas cocinadas, saltadas o sobras, el cambio se rechaza.
      </p>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Primer día
        <select v-model="dateA" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option v-for="day in days" :key="day.date" :value="day.date">{{ day.label }} {{ day.shortDate }}</option>
        </select>
      </label>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Segundo día
        <select v-model="dateB" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option v-for="day in days" :key="day.date" :value="day.date">{{ day.label }} {{ day.shortDate }}</option>
        </select>
      </label>

      <p v-if="dateA === dateB" class="text-xs font-semibold text-amber-600 dark:text-amber-300">
        Elige dos días distintos.
      </p>
      <p v-if="error" role="alert" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="saving || dateA === dateB || dateA === '' || dateB === ''" @click="emit('swap', dateA, dateB)">
        {{ saving ? 'Intercambiando…' : 'Intercambiar días' }}
      </button>
      <button type="button" class="btn-outline min-h-[44px] w-full rounded-xl text-sm font-bold" @click="emit('close')">
        Cancelar
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';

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
