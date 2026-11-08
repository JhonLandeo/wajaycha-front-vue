<template>
  <section v-if="hasPlan" aria-labelledby="planned-income-heading"
    class="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-gray-100 pt-3 text-xs dark:border-neutral-700">
    <h2 id="planned-income-heading" class="sr-only">Ingreso planificado</h2>

    <p class="flex items-baseline gap-1.5 whitespace-nowrap">
      <span class="font-semibold uppercase tracking-wider text-gray-400">Ingreso</span>
      <span class="text-sm font-bold text-gray-900 dark:text-neutral-100">{{ formatCurrency(plannedIncome ?? 0) }}</span>
    </p>

    <div class="flex min-w-[140px] flex-1 items-center gap-2">
      <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-neutral-700" role="progressbar"
        :aria-valuenow="Math.round(Math.min(assignedShare, 100))" aria-valuemin="0" aria-valuemax="100"
        aria-label="Porcentaje del ingreso planificado ya asignado">
        <div class="h-full transition-all duration-700 ease-out" :class="isOver ? 'bg-red-500' : 'bg-primary'"
          :style="{ width: `${Math.min(assignedShare, 100)}%` }"></div>
      </div>
      <span class="whitespace-nowrap text-[11px] font-semibold text-gray-500 dark:text-neutral-400">
        {{ assignedShare }}% asignado
      </span>
    </div>

    <p class="flex items-baseline gap-1.5 whitespace-nowrap">
      <span class="font-semibold uppercase tracking-wider" :class="isOver ? 'text-red-500' : 'text-gray-400'">
        {{ isOver ? 'De más' : 'Sin asignar' }}
      </span>
      <span class="text-sm font-bold" :class="isOver ? 'text-red-600' : 'text-primaryDeep dark:text-primary'">
        {{ formatCurrency(Math.abs(unassigned)) }}
      </span>
    </p>

    <router-link :to="{ name: 'income' }"
      class="inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap font-bold text-primaryDeep hover:underline dark:text-primary">
      <v-icon name="fa-edit" scale="0.6" aria-hidden="true" />
      Editar
    </router-link>
  </section>

  <section v-else aria-label="Ingreso planificado"
    class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs dark:border-neutral-700">
    <p class="text-gray-500 dark:text-neutral-400">
      Sin ingreso planificado: Pareto no puede comparar tus metas.
    </p>
    <router-link :to="{ name: 'income' }"
      class="inline-flex min-h-[32px] items-center font-bold text-primaryDeep hover:underline dark:text-primary">
      Definir ingreso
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

const hasPlan = computed(() => props.plannedIncome !== null && props.plannedIncome > 0);
const unassigned = computed(() => (props.plannedIncome ?? 0) - props.allocated);
const isOver = computed(() => unassigned.value < 0);

const assignedShare = computed(() => {
  if (!props.plannedIncome) return 0;
  return Number(((props.allocated * 100) / props.plannedIncome).toFixed(1));
});
</script>
