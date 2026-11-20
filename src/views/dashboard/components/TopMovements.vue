<template>
  <div class="flex flex-col gap-3 h-full">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-base md:text-lg font-black text-ink tracking-tight">
        Mayores movimientos
      </h3>
      <div class="inline-flex p-1 bg-surface-hover rounded-xl" role="group" aria-label="Tipo de movimiento">
        <button
          v-for="option in modes"
          :key="option.value"
          type="button"
          :aria-pressed="mode === option.value"
          :class="mode === option.value
            ? 'bg-surface text-action-strong shadow-sm'
            : 'text-ink-muted hover:text-ink-soft'"
          class="px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-300"
          @click="mode = option.value">
          {{ option.label }}
        </button>
      </div>
    </div>

    <ol v-if="rows.length > 0" class="flex-1 flex flex-col gap-2.5 overflow-y-auto pr-1">
      <li v-for="(row, index) in rows" :key="row.name" class="flex items-center gap-3">
        <span
          class="w-6 h-6 shrink-0 rounded-lg flex items-center justify-center text-2xs font-black"
          :class="rankClass">
          {{ index + 1 }}
        </span>

        <div class="flex-1 min-w-0">
          <div class="flex items-baseline justify-between gap-2">
            <span class="truncate text-sm font-semibold text-ink-soft" :title="row.name">
              {{ row.name }}
            </span>
            <span class="shrink-0 text-sm font-black text-ink">
              {{ formatCurrency(row.value) }}
            </span>
          </div>
          <div class="mt-1 h-1.5 rounded-full bg-surface-hover overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500" :class="barClass" :style="{ width: `${row.width}%` }"></div>
          </div>
        </div>

        <span class="w-11 shrink-0 text-right text-xs font-bold text-ink-faint">
          {{ row.share.toFixed(1) }}%
        </span>
      </li>
    </ol>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon name="hi-search" scale="1.8" class="text-ink-faint" />
      <p class="text-sm text-ink-muted">
        Sin {{ mode === 'expense' ? 'gastos' : 'ingresos' }} en el periodo.
      </p>
    </div>

    <p class="text-2xs font-medium text-ink-faint">
      Porcentaje sobre el total del periodo.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { TopFive } from "@/interfaces/IDashboard";

const props = defineProps<{
  expenses: TopFive[];
  incomes: TopFive[];
  totalExpense: number;
  totalIncome: number;
}>();

type Mode = "expense" | "income";

const mode = ref<Mode>("expense");

const modes: Array<{ label: string; value: Mode }> = [
  { label: "Gastos", value: "expense" },
  { label: "Ingresos", value: "income" }
];

const rows = computed(() => {
  const source = mode.value === "expense" ? props.expenses : props.incomes;
  const total = mode.value === "expense" ? props.totalExpense : props.totalIncome;
  const sorted = [...source].sort((a, b) => Number(b.value) - Number(a.value));
  const max = sorted.length > 0 ? Number(sorted[0].value) : 0;

  return sorted.map((item) => {
    const value = Number(item.value);

    return {
      name: item.name,
      value,
      width: max > 0 ? (value / max) * 100 : 0,
      share: total > 0 ? (value / total) * 100 : 0
    };
  });
});

const barClass = computed(() => mode.value === "expense"
  ? "bg-danger"
  : "bg-success");

const rankClass = computed(() => mode.value === "expense"
  ? "bg-danger/10 text-danger"
  : "bg-success/10 text-success");
</script>
