<template>
  <section v-if="hasPlan" class="card p-5" aria-labelledby="planned-income-heading">
    <h2 id="planned-income-heading" class="sr-only">Ingreso planificado</h2>

    <div class="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
      <div class="col-span-2 sm:col-span-1">
        <p class="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Ingreso planificado</p>
        <p class="text-2xl font-bold text-gray-900 dark:text-neutral-100">{{ formatCurrency(plannedIncome ?? 0) }}</p>
      </div>

      <div>
        <p class="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Asignado</p>
        <p class="text-lg font-bold text-gray-900 dark:text-neutral-100">{{ formatCurrency(allocated) }}</p>
        <p class="text-xs font-semibold text-gray-400">{{ assignedShare }}%</p>
      </div>

      <div>
        <p class="mb-1 text-xs font-semibold uppercase tracking-wider" :class="isOver ? 'text-red-500' : 'text-gray-400'">
          {{ isOver ? 'Presupuestaste de más' : 'Sin asignar' }}
        </p>
        <p class="text-lg font-bold" :class="isOver ? 'text-red-600' : 'text-primaryDeep dark:text-primary'">
          {{ formatCurrency(Math.abs(unassigned)) }}
        </p>
        <p class="text-xs font-semibold" :class="isOver ? 'text-red-500' : 'text-gray-400'">{{ unassignedShare }}%</p>
      </div>

      <div>
        <p class="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Ingreso real</p>
        <p class="text-lg font-bold text-gray-900 dark:text-neutral-100">{{ formatCurrency(actualIncome) }}</p>
      </div>
    </div>

    <div class="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-200 shadow-inner dark:bg-neutral-700/80"
      role="progressbar" :aria-valuenow="Math.round(Math.min(assignedShare, 100))" aria-valuemin="0" aria-valuemax="100"
      aria-label="Porcentaje del ingreso planificado ya asignado">
      <div class="h-full transition-all duration-700 ease-out" :class="isOver ? 'bg-red-500' : 'bg-primary'"
        :style="{ width: `${Math.min(assignedShare, 100)}%` }"></div>
    </div>

    <router-link :to="{ name: 'income' }" class="mt-3 inline-block text-xs font-bold text-primaryDeep hover:underline dark:text-primary">
      Editar ingreso planificado
    </router-link>
  </section>

  <section v-else class="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h2 class="text-sm font-bold text-gray-900 dark:text-neutral-100">Define tu ingreso planificado</h2>
      <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
        Sin un ingreso de referencia no se pueden comparar las metas 35/45/20 ni mostrar cuánto queda sin asignar.
      </p>
    </div>
    <router-link :to="{ name: 'income' }" class="btn-primary min-h-[44px] justify-center text-sm">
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
  actualIncome: number;
}>();

const hasPlan = computed(() => props.plannedIncome !== null && props.plannedIncome > 0);
const unassigned = computed(() => (props.plannedIncome ?? 0) - props.allocated);
const isOver = computed(() => unassigned.value < 0);

const assignedShare = computed(() => {
  if (!props.plannedIncome) return 0;
  return Number(((props.allocated * 100) / props.plannedIncome).toFixed(1));
});

const unassignedShare = computed(() => {
  if (!props.plannedIncome) return 0;
  return Number(((Math.abs(unassigned.value) * 100) / props.plannedIncome).toFixed(1));
});
</script>
