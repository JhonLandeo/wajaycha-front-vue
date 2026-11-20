<template>
  <Card
    padding="none"
    class="group relative p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">

    <!-- Top Section: Initial & Name -->
    <div class="flex items-center mb-4">
      <div class="flex items-center gap-4 flex-1 min-w-0">
        <div
          :style="{ backgroundColor: avatarColor(category.name) }"
          class="w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-inner">
          {{ category.name.charAt(0).toUpperCase() }}
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="text-lg leading-tight group-hover:text-action-strong transition-colors truncate" v-tooltip="category.name">
            {{ category.name }}
          </h3>
          <span class="text-2xs uppercase font-bold tracking-widest text-ink-faint">
            {{ category.type === 'expense' ? 'Gasto' : 'Ingreso' }}
          </span>
          <Badge v-if="isYearly" variant="warning" class="ml-2">
            Anual
          </Badge>
        </div>
      </div>

      <!--
        Estas acciones estaban escondidas con `opacity-0` hasta el hover. En un
        teléfono no hay hover: eran invisibles y, aun así, clickeables y
        enfocables — un botón fantasma que responde al dedo. Con `can-hover:` el
        escondite sólo existe donde hay puntero.
      -->
      <div
        class="absolute top-4 right-4 flex gap-1 can-hover:opacity-0 can-hover:translate-x-2 can-hover:group-hover:opacity-100 can-hover:group-hover:translate-x-0 transition-all duration-300 motion-reduce:transition-none bg-surface/90 backdrop-blur-sm p-1.5 rounded-xl shadow-lg border border-line-soft/50 z-raised">
        <IconButton
          size="sm"
          icon="fa-edit"
          :label="`Editar la categoría ${category.name}`"
          tone="info"
          @click="$emit('edit', category)" />
        <IconButton
          size="sm"
          icon="fa-cog"
          :label="`Ver las reglas de la categoría ${category.name}`"
          tone="info"
          @click="$emit('rules', category.id)" />
        <IconButton
          size="sm"
          icon="fa-trash-alt"
          :label="`Eliminar la categoría ${category.name}`"
          variant="danger"
          @click="$emit('delete', category.id)" />
      </div>
    </div>

    <!-- Middle Section: Finances -->
    <div class="grid grid-cols-2 gap-4 mb-5">
      <div class="flex flex-col">
        <span class="text-2xs uppercase font-bold tracking-widest text-ink-faint">
          {{ isYearly ? 'Presupuesto anual' : 'Presupuesto' }}
        </span>
        <span class="text-sm font-semibold text-ink-soft">
          {{ formatCurrency(category.monthly_budget) }}
        </span>
      </div>
      <div class="flex flex-col items-end">
        <span class="text-2xs uppercase font-bold tracking-widest text-ink-faint">
          {{ isYearly ? 'Gasto del mes' : 'Disponible' }}
        </span>
        <span v-if="isYearly" class="text-sm font-bold text-ink-soft">
          {{ formatCurrency(category.spent) }}
        </span>
        <span v-else :class="[category.available_budget < 0 ? 'text-danger' : 'text-success', 'text-sm font-bold']">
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
    <p v-if="isYearly" class="text-xs text-ink-muted">
      Se mide contra el año, no contra el mes.
    </p>

    <!-- Bottom Section: Progress Bar -->
    <div v-else class="space-y-2">
      <div class="flex justify-between items-end">
        <span class="text-2xs uppercase font-bold tracking-widest text-ink-faint">Consumo</span>
        <span
          :class="[textProgress(category.percentage_spent), 'text-xs font-bold font-mono px-2 py-0.5 rounded-full']">
          {{ category.percentage_spent }}%
        </span>
      </div>
      <div class="w-full h-2.5 bg-surface-hover rounded-full overflow-hidden">
        <div class="h-full rounded-full transition-all duration-1000 ease-out"
          :class="bgProgress(category.percentage_spent)"
          :style="{ width: `${Math.min(category.percentage_spent, 100)}%` }"></div>
      </div>
      <div class="flex justify-between text-2xs text-ink-faint font-medium whitespace-nowrap">
        <span>0%</span>
        <span>Gasto: {{ formatCurrency(category.spent) }}</span>
        <span>100%</span>
      </div>
    </div>

    <!-- Rule Badge (if any) -->
    <div v-if="category.rule_quantity > 0"
      class="mt-4 pt-4 border-t border-line-soft flex justify-end">
      <button
        type="button"
        :aria-label="`Ver las ${category.rule_quantity} reglas de la categoría ${category.name}`"
        @click="$emit('rules', category.id)">
        <Badge variant="info">{{ category.rule_quantity }} REGLAS ACTIVAS</Badge>
      </button>
    </div>
  </Card>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { avatarPalette } from "@/design/tokens";
import Badge from "@/components/Badge.vue";
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";
import { formatCurrency } from "@/utils/formatters";
import type { ICategoryReport } from "@/interfaces/ICategory";

const props = defineProps<{
  category: ICategoryReport;
}>();

defineEmits(['edit', 'delete', 'rules']);

// Defensivo con el ausente: las filas creadas antes de la columna y cualquier
// respuesta que no la traiga son mensuales, que es lo que ya significaban.
const isYearly = computed(() => props.category.budget_period === 'yearly');

const avatarColor = (name: string) => {
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return avatarPalette[hash % avatarPalette.length];
};

const bgProgress = (percentage: number) => {
  if (percentage <= 50) return 'bg-success';
  if (percentage <= 80) return 'bg-warning';
  return 'bg-danger';
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) return 'text-success bg-success/10';
  if (percentage <= 80) return 'text-warning bg-warning/10';
  return 'text-danger bg-danger/10';
};
</script>
