<template>
  <div
    class="card group relative p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">

    <!-- Top Section: Initial & Name -->
    <div class="flex items-center mb-4">
      <div class="flex items-center gap-4 flex-1 min-w-0">
        <div
          :class="[getInitialBg(category.name), 'w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-inner']">
          {{ category.name.charAt(0).toUpperCase() }}
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="text-lg leading-tight group-hover:text-primary transition-colors truncate" v-tooltip="category.name">
            {{ category.name }}
          </h3>
          <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400">
            {{ category.type === 'expense' ? 'Gasto' : 'Ingreso' }}
          </span>
          <span v-if="isYearly"
            class="ml-2 text-[10px] uppercase font-bold tracking-widest text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded">
            Anual
          </span>
        </div>
      </div>

      <!--
        Estas acciones estaban escondidas con `opacity-0` hasta el hover. En un
        teléfono no hay hover: eran invisibles y, aun así, clickeables y
        enfocables — un botón fantasma que responde al dedo. Editar una
        categoría desde el celular era imposible salvo por accidente.

        Con `can-hover:` el escondite sólo existe donde hay puntero. Donde no,
        se ven siempre, que es lo único honesto.
      -->
      <div
        class="absolute top-4 right-4 flex gap-1 can-hover:opacity-0 can-hover:translate-x-2 can-hover:group-hover:opacity-100 can-hover:group-hover:translate-x-0 transition-all duration-300 motion-reduce:transition-none bg-white/90 dark:bg-neutral-800/90 backdrop-blur-sm p-1.5 rounded-xl shadow-lg border border-gray-100 dark:border-neutral-700/50 z-10">
        <button @click="$emit('edit', category)"
          class="p-2.5 md:p-1.5 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg text-orange-600 dark:text-orange-400 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
          :aria-label="`Editar la categoría ${category.name}`" title="Editar">
          <v-icon name="fa-edit" scale="0.8" />
        </button>
        <button @click="$emit('rules', category.id)"
          class="p-2.5 md:p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
          :aria-label="`Ver las reglas de la categoría ${category.name}`" title="Reglas">
          <v-icon name="fa-cog" scale="0.8" />
        </button>
        <button @click="$emit('delete', category.id)"
          class="p-2.5 md:p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg text-red-600 dark:text-red-400 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
          :aria-label="`Eliminar la categoría ${category.name}`" title="Eliminar">
          <v-icon name="fa-trash-alt" scale="0.8" />
        </button>
      </div>
    </div>

    <!-- Middle Section: Finances -->
    <div class="grid grid-cols-2 gap-4 mb-5">
      <div class="flex flex-col">
        <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400">
          {{ isYearly ? 'Presupuesto anual' : 'Presupuesto' }}
        </span>
        <span class="text-sm font-semibold text-gray-700 dark:text-neutral-300">
          {{ formatCurrency(category.monthly_budget) }}
        </span>
      </div>
      <div class="flex flex-col items-end">
        <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400">
          {{ isYearly ? 'Gasto del mes' : 'Disponible' }}
        </span>
        <span v-if="isYearly" class="text-sm font-bold text-gray-700 dark:text-neutral-300">
          {{ formatCurrency(category.spent) }}
        </span>
        <span v-else :class="[category.available_budget < 0 ? 'text-red-500' : 'text-green-600', 'text-sm font-bold']">
          {{ formatCurrency(category.available_budget) }}
        </span>
      </div>
    </div>

    <!--
      La barra se oculta en un presupuesto anual, no se re-etiqueta.
      Este reporte es mensual: `spent` es de este mes y `percentage_spent` lo
      divide entre el presupuesto, que aca es del año. Esa barra siempre se veria
      casi vacia sin importar cuanto quede del sobre, y una barra tranquilizadora
      es peor que ninguna barra. El consumo real del año lo narra el coach.
    -->
    <p v-if="isYearly" class="text-xs text-gray-500 dark:text-neutral-400">
      Se mide contra el año, no contra el mes.
    </p>

    <!-- Bottom Section: Progress Bar -->
    <div v-else class="space-y-2">
      <div class="flex justify-between items-end">
        <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400">Consumo</span>
        <span
          :class="[textProgress(category.percentage_spent), 'text-xs font-bold font-mono px-2 py-0.5 rounded-full']">
          {{ category.percentage_spent }}%
        </span>
      </div>
      <div class="w-full h-2.5 bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden">
        <div class="h-full rounded-full transition-all duration-1000 ease-out"
          :class="bgProgress(category.percentage_spent)"
          :style="{ width: `${Math.min(category.percentage_spent, 100)}%` }"></div>
      </div>
      <div class="flex justify-between text-[10px] text-gray-400 font-medium whitespace-nowrap">
        <span>0%</span>
        <span>Gasto: {{ formatCurrency(category.spent) }}</span>
        <span>100%</span>
      </div>
    </div>

    <!-- Rule Badge (if any) -->
    <div v-if="category.rule_quantity > 0"
      class="mt-4 pt-4 border-t border-gray-50 dark:border-neutral-700/50 flex justify-end">
      <button @click="$emit('rules', category.id)"
        class="text-[10px] bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded-md font-bold uppercase tracking-widest hover:bg-indigo-100 transition-colors">
        {{ category.rule_quantity }} REGLAS ACTIVAS
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { ICategoryReport } from "@/interfaces/ICategory";

const props = defineProps<{
  category: ICategoryReport;
}>();

defineEmits(['edit', 'delete', 'rules']);

// Defensivo con el ausente: las filas creadas antes de la columna y cualquier
// respuesta que no la traiga son mensuales, que es lo que ya significaban.
const isYearly = computed(() => props.category.budget_period === 'yearly');

const getInitialBg = (name: string) => {
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colors = [
    'bg-blue-500', 'bg-purple-500', 'bg-indigo-500',
    'bg-teal-500', 'bg-emerald-500', 'bg-orange-500',
    'bg-rose-500', 'bg-violet-500'
  ];
  return colors[hash % colors.length];
};

const bgProgress = (percentage: number) => {
  if (percentage <= 50) return 'bg-gradient-to-r from-green-400 to-green-600';
  if (percentage <= 80) return 'bg-gradient-to-r from-yellow-400 to-yellow-600';
  return 'bg-gradient-to-r from-red-400 to-red-600';
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) return 'text-green-600 bg-green-50 dark:bg-green-900/20';
  if (percentage <= 80) return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
  return 'text-red-600 bg-red-50 dark:bg-red-900/20';
};
</script>

<style scoped>
.group:hover .shadow-xl {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.02);
}
</style>
