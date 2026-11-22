<template>
  <div class="min-w-0 space-y-4 p-4 md:p-6">
    <Card size="lg" padding="none" class="p-5">
      <h1 class="text-xl font-black tracking-tight text-ink">Cargos recurrentes</h1>
      <p class="mt-1 max-w-2xl text-sm text-ink-muted">
        Suscripciones, alquiler y todo lo que se cobra solo. Se lee de tus movimientos de los
        últimos {{ windowMonths }} meses.
      </p>
    </Card>

    <AsyncBoundary
      :loading="loading"
      :error="error"
      :empty="report !== null && report.count === 0"
      loading-text="Leyendo tus movimientos…"
      empty-title="Todavía no hay cargos recurrentes."
      empty-description="Cuando un mismo comercio te cobre un monto parecido con regularidad, aparece acá."
      @retry="load">
      <template v-if="report">
        <RecurringSummary :report="report" />

        <div class="space-y-3">
          <RecurringChargeRow
            v-for="charge in report.charges"
            :key="charge.merchant"
            :charge="charge" />
        </div>

        <p class="text-xs text-ink-faint">
          Detectado por la frecuencia y la estabilidad del monto. Puede incluir cargos que no sean
          suscripciones: es una lectura de tus movimientos, no una recomendación.
        </p>
      </template>
    </AsyncBoundary>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from "vue";
import AsyncBoundary from "@/components/AsyncBoundary.vue";
import Card from "@/components/Card.vue";
import type { IRecurringChargeReport } from "@/interfaces/IRecurring";
import RecurringChargeRepository from "@/repositories/RecurringChargeRepository";
import RecurringChargeRow from "@/views/recurring/components/RecurringChargeRow.vue";
import RecurringSummary from "@/views/recurring/components/RecurringSummary.vue";

const report = ref<IRecurringChargeReport | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const windowMonths = computed(() => report.value?.window_months ?? 24);

const load = async () => {
  loading.value = true;
  error.value = null;

  try {
    const { data } = await RecurringChargeRepository.index();
    report.value = data.data;
  } catch {
    report.value = null;
    error.value = "No se pudieron leer tus cargos recurrentes.";
  } finally {
    loading.value = false;
  }
};

onMounted(load);
</script>
