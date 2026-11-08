<template>
  <section v-if="showNotice" aria-label="Ingreso planificado"
    class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
    :class="isOver ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-300'">
    <p class="flex items-center gap-1.5">
      <v-icon name="hi-exclamation-circle" scale="0.7" aria-hidden="true" />
      <span v-if="isOver">
        Presupuestaste <strong>{{ formatCurrency(Math.abs(unassigned)) }}</strong> de más sobre tu ingreso de
        {{ formatCurrency(plannedIncome ?? 0) }}.
      </span>
      <span v-else>
        Te quedan <strong>{{ formatCurrency(unassigned) }}</strong> sin asignar de tu ingreso de
        {{ formatCurrency(plannedIncome ?? 0) }}.
      </span>
    </p>
    <router-link :to="{ name: 'income' }"
      class="inline-flex min-h-[24px] items-center font-bold underline-offset-2 hover:underline">
      Editar ingreso
    </router-link>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCurrency } from '@/utils/formatters';

const props = defineProps<{
  plannedIncome: number | null;
  allocated: number;
}>();

const unassigned = computed(() =>
  Number(((props.plannedIncome ?? 0) - props.allocated).toFixed(2))
);
const isOver = computed(() => unassigned.value < 0);
const showNotice = computed(() =>
  props.plannedIncome !== null && props.plannedIncome > 0 && unassigned.value !== 0
);
</script>
