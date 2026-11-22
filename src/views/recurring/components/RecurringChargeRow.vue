<template>
  <Card as="article" padding="none" class="p-4 sm:p-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="truncate text-base font-bold text-ink">{{ charge.merchant }}</h2>
          <Badge variant="neutral" size="md">{{ charge.cadence_label }}</Badge>
        </div>
        <p class="mt-1 text-sm text-ink-muted">
          {{ formatCurrency(charge.amount) }} por cobro
          <span class="text-ink-faint">·</span>
          {{ charge.occurrences }} {{ charge.occurrences === 1 ? "cobro" : "cobros" }}
          <span class="text-ink-faint">·</span>
          último el {{ formatShortDate(charge.last_charged_on) }}
        </p>
      </div>

      <div class="shrink-0 text-right">
        <p class="text-base font-black tabular-nums text-ink">{{ formatCurrency(charge.annual_equivalent) }}</p>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">al año</p>
      </div>
    </div>

    <p class="mt-3 text-xs text-ink-faint">
      Próximo esperado el {{ formatShortDate(charge.next_expected_on) }}
      <template v-if="charge.cadence !== 'annual'">
        <span class="text-ink-faint">·</span>
        {{ formatCurrency(charge.monthly_equivalent) }} al mes
      </template>
    </p>
  </Card>
</template>

<script lang="ts" setup>
import Badge from "@/components/Badge.vue";
import Card from "@/components/Card.vue";
import type { IRecurringCharge } from "@/interfaces/IRecurring";
import { formatCurrency, formatShortDate } from "@/utils/formatters";

defineProps<{
  charge: IRecurringCharge;
}>();
</script>
