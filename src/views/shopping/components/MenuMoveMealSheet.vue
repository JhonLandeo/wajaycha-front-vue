<template>
  <BaseBottomSheet title="Mover comida" description="Mueve o intercambia una comida entre dos días." @close="emit('close')">
    <div class="space-y-4 pb-2">
      <p class="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
        Solo comidas pendientes y sin sobras. Si ya cocinaste o hay sobras, primero ajusta esa comida.
      </p>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Comida
        <select v-model="meal" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option v-for="option in meals" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Desde
        <select v-model="fromDate" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option v-for="day in days" :key="day.date" :value="day.date">{{ day.label }} {{ day.shortDate }}</option>
        </select>
      </label>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Hacia
        <select v-model="toDate" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option v-for="day in days" :key="day.date" :value="day.date" :disabled="day.date === fromDate">
            {{ day.label }} {{ day.shortDate }}
          </option>
        </select>
      </label>

      <p v-if="fromDate === toDate" class="text-xs font-semibold text-amber-600 dark:text-amber-300">
        Elige dos días distintos.
      </p>
      <p v-if="error" role="alert" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="saving || fromDate === toDate || fromDate === '' || toDate === ''" @click="emit('move', fromDate, toDate, meal)">
        {{ saving ? 'Moviendo…' : 'Mover comida' }}
      </button>
      <button type="button" class="btn-outline min-h-[44px] w-full rounded-xl text-sm font-bold" @click="emit('close')">
        Cancelar
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type { MealType } from '@/interfaces/IShopping';

const props = defineProps<{
  days: { date: string; label: string; shortDate: string }[];
  meals: { value: MealType; label: string }[];
  initialDate: string;
  initialMeal: MealType;
  saving: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'move', fromDate: string, toDate: string, meal: MealType): void;
}>();

const fromDate = ref(props.days.some((day) => day.date === props.initialDate) ? props.initialDate : props.days[0]?.date ?? '');
const toDate = ref(props.days.find((day) => day.date !== fromDate.value)?.date ?? '');
const meal = ref<MealType>(props.initialMeal);

watch(fromDate, (value) => {
  if (toDate.value === value) {
    toDate.value = props.days.find((day) => day.date !== value)?.date ?? '';
  }
});
</script>
