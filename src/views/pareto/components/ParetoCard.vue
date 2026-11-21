<template>
  <Card
    padding="none"
    class="hover:shadow-md transition-shadow duration-300 p-6 group flex flex-col h-full min-w-0">
    <div class="flex items-center justify-between gap-3 mb-4">
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <h3 class="text-lg font-bold text-ink group-hover:text-action-strong transition-colors">
          {{ name }}
        </h3>
        <Badge variant="info" title="Tu meta establecida">
          Meta: {{ percentage }}%
        </Badge>
        <span class="text-xs font-semibold px-2 py-0.5 rounded-md border" :class="percentageDiffClass"
          :title="`Porcentaje real basado en tus categorías, con los sobres anuales contados a un doceavo: ${actualPercentage}%`">
          Configurado: {{ actualPercentage }}%
        </span>
      </div>
      <div class="flex shrink-0 gap-2">
        <IconButton
          size="sm"
          icon="fa-edit"
          :label="`Editar ${name}`"
          variant="outline"
          tone="info"
          @click="$emit('edit')" />
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 mb-6">
      <div>
        <p class="text-xs text-ink-muted uppercase tracking-wider mb-1 font-semibold"
          title="Solo las categorías de ritmo mensual. Los sobres anuales se listan aparte.">
          Presupuesto mensual</p>
        <p class="text-lg font-bold text-ink">{{ formatCurrency(budget) }}</p>
      </div>
      <div>
        <p class="text-xs text-ink-muted uppercase tracking-wider mb-1 font-semibold">Gastado</p>
        <p class="text-lg font-bold" :class="spent > budget ? 'text-danger' : 'text-success'">
          {{ formatCurrency(spent) }}
        </p>
      </div>
    </div>

    <div class="mb-5">
      <div class="flex justify-between items-end gap-3 mb-2">
        <span class="text-sm font-medium text-ink-muted">Progreso</span>
        <span class="text-sm font-bold" :class="spent > budget ? 'text-danger' : 'text-ink'">
          {{ percentageSpent }}%
          <span class="font-medium text-ink-muted">
            ({{ formatCurrency(spent) }})
          </span>
        </span>
      </div>
      <div class="w-full bg-surface-hover rounded-full h-2.5 overflow-hidden shadow-inner">
        <div class="h-full transition-all duration-700 ease-out" :class="progressColor"
          :style="{ width: `${Math.min(percentageSpent, 100)}%` }"></div>
      </div>
    </div>

    <div class="flex-1 flex flex-col">
      <ParetoRhythmList
        :categories="rhythmCategories"
        :band-id="id"
        :budget="budget"
        @edit-category="$emit('edit-category', $event)"
        @view-transactions="$emit('view-transactions', $event)"
        @refresh="$emit('refresh')"
        @category-reassigned="$emit('category-reassigned', $event)" />

      <!--
        Los sobres anuales viven en la misma tarjeta porque siguen perteneciendo
        a la banda —salud es una necesidad— y su doceavo ya cuenta en
        "Configurado %". Lo que se separa es la BARRA: un sobre se consume a
        saltos, y promediarlo contra un mes produce una advertencia sobre un
        presupuesto que nadie pasó. Por eso cada sobre lleva su propia línea con
        su consumo del año y no hay barra agregada para el grupo.
      -->
      <ParetoEnvelopeList
        :categories="envelopeCategories"
        :band-id="id"
        @edit-category="$emit('edit-category', $event)"
        @view-transactions="$emit('view-transactions', $event)"
        @refresh="$emit('refresh')"
        @category-reassigned="$emit('category-reassigned', $event)" />
    </div>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import Badge from "@/components/Badge.vue";
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";
import ParetoEnvelopeList from "@/views/pareto/components/ParetoEnvelopeList.vue";
import ParetoRhythmList from "@/views/pareto/components/ParetoRhythmList.vue";
import { describeBand } from "@/utils/paretoBand";
import type { IParetoCategory } from "@/interfaces/IPareto";

const props = defineProps<{
  id: number;
  name: string;
  percentage: number;
  actualPercentage: number;
  budget: number;
  spent: number;
  percentageSpent: number;
  categories: IParetoCategory[];
}>();

defineEmits(["edit", "category-reassigned", "edit-category", "refresh", "view-transactions"]);

const rhythmCategories = computed(() =>
  props.categories.filter((category) => category.budget_period !== "yearly")
);

const envelopeCategories = computed(() =>
  props.categories.filter((category) => category.budget_period === "yearly")
);

const PROGRESS_COLORS = {
  "on-track": "bg-success",
  warning: "bg-warning",
  over: "bg-danger",
  unbudgeted: "bg-line-strong",
} as const;

const progressColor = computed(
  () => PROGRESS_COLORS[describeBand(props.spent, props.budget, props.percentageSpent).status]
);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);

const percentageDiffClass = computed(() => {
  const diff = Math.abs(props.actualPercentage - props.percentage);
  if (diff <= 2) return "bg-success/10 text-success border-success/30";
  if (diff <= 5) return "bg-warning/10 text-warning border-warning/30";
  return "bg-danger/10 text-danger border-danger/30";
});
</script>
