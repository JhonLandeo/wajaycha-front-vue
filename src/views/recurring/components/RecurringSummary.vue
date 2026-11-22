<template>
  <Card as="section" size="lg" padding="none" class="p-5">
    <div class="grid gap-4 sm:grid-cols-3">
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Costo anual</p>
        <p class="mt-1 text-2xl font-black tabular-nums tracking-tight text-ink">
          {{ formatCurrency(report.annual_total) }}
        </p>
      </div>
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Equivalente mensual</p>
        <p class="mt-1 text-xl font-black tabular-nums tracking-tight text-ink-soft">
          {{ formatCurrency(report.monthly_total) }}
        </p>
      </div>
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Cargos detectados</p>
        <p class="mt-1 text-xl font-black tabular-nums tracking-tight text-ink-soft">
          {{ report.count }}
        </p>
      </div>
    </div>
  </Card>
</template>

<script lang="ts" setup>
import Card from "@/components/Card.vue";
import type { IRecurringChargeReport } from "@/interfaces/IRecurring";
import { formatCurrency } from "@/utils/formatters";

defineProps<{
  report: IRecurringChargeReport;
}>();
</script>
