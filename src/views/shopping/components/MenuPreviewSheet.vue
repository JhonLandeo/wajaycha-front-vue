<template>
  <BaseBottomSheet title="Previsualizar semana" description="Nada se guarda hasta que apliques la propuesta."
    @close="emit('cancel')">
    <div class="space-y-4 pb-2">
      <p v-if="source === 'fallback'" class="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
        La IA no respondió; esta propuesta se armó con tu recetario y tus reglas.
      </p>

      <div v-if="groups.length === 0" class="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
        La propuesta quedó vacía. Puedes cancelar y volver a sugerir.
      </div>

      <section v-for="group in groups" :key="group.date" class="space-y-1.5">
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-xs font-bold uppercase tracking-wider text-gray-400">{{ group.label }}</h3>
          <button type="button" class="text-[10px] font-bold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
            :disabled="applying" @click="emit('clear-day', group.date)">
            Vaciar día
          </button>
        </div>

        <ul class="divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-neutral-700 dark:border-neutral-700">
          <li v-for="entry in group.entries" :key="entry.id" class="flex items-start justify-between gap-3 px-3 py-2.5">
            <div class="min-w-0">
              <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{{ entry.meal_type_label }}</p>
              <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">{{ entryTitle(entry) }}</p>
              <p class="mt-0.5 text-[11px] text-gray-400">
                {{ entry.kind_label }} · {{ entry.servings }} porc.
                <template v-if="entry.cook_servings > entry.servings"> · cocina {{ entry.cook_servings }}</template>
              </p>
            </div>
            <button type="button" class="shrink-0 text-[10px] font-bold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
              :disabled="applying" @click="emit('remove-entry', entry.id)">
              Quitar
            </button>
          </li>
        </ul>
      </section>

      <p v-if="error" role="alert" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="applying" @click="emit('apply')">
        {{ applying ? 'Aplicando…' : 'Aplicar semana' }}
      </button>
      <button type="button" class="min-h-[44px] w-full rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20"
        :disabled="applying" @click="emit('clear-week')">
        Vaciar propuesta
      </button>
      <button type="button" class="btn-outline min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="applying" @click="emit('cancel')">
        Cancelar
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type { IMealPlan, IMealPlanEntry } from '@/interfaces/IShopping';
import { formatDayMonth } from '@/utils/shoppingFormat';

const props = defineProps<{
  preview: IMealPlan;
  source: 'ai' | 'fallback';
  applying: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'apply'): void;
  (e: 'remove-entry', id: number): void;
  (e: 'clear-day', date: string): void;
  (e: 'clear-week'): void;
}>();

const groups = computed(() => {
  const map = new Map<string, IMealPlanEntry[]>();

  for (const entry of props.preview.entries) {
    const rows = map.get(entry.plan_date) ?? [];
    rows.push(entry);
    map.set(entry.plan_date, rows);
  }

  return Array.from(map.entries()).map(([date, entries]) => ({
    date,
    label: formatDayMonth(date),
    entries
  }));
});

const entryTitle = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out') return 'Comer fuera';
  if (entry.kind === 'free') return 'Comida libre';
  return entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? 'Receta';
};
</script>
