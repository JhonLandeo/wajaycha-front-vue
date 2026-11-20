<!--
    Un sobre anual dentro de una banda.

    Fila propia y no una mas de la lista de arriba: su monto cubre el año
    entero, asi que compararlo contra el gasto de un mes no significa nada. Lo
    que se muestra es su consumo del año, y por eso el porcentaje dice "del
    sobre" y no "de lo gastado".
-->
<template>
    <button type="button"
        class="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-warning/10 can-hover:hover:bg-warning/5"
        :aria-label="accessibleName" @click="emit('select')">
        <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-ink">{{ category.name }}</p>
            <p class="mt-0.5 text-xs text-ink-muted">
                {{ formatCurrency(category.spent) }} de {{ formatCurrency(category.budget_in_window) }} en el año
            </p>
        </div>

        <span class="shrink-0 text-sm font-bold tabular-nums" :class="tone">{{ usage }}%</span>

        <v-icon name="hi-chevron-right" class="shrink-0 text-ink-faint" aria-hidden="true" />
    </button>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import type { IParetoCategory } from '@/interfaces/IPareto';
import { formatCurrency } from '@/utils/formatters';
import { describeBand } from '@/utils/paretoBand';

const props = defineProps<{ category: IParetoCategory }>();

const emit = defineEmits<{ select: [] }>();

const usage = computed(() => {
    if (!props.category.budget_in_window) return 0;
    return Number(((props.category.spent * 100) / props.category.budget_in_window).toFixed(1));
});

const health = computed(() => describeBand(props.category.spent, props.category.budget_in_window, usage.value));

const TONES = {
    'on-track': 'text-warning',
    warning: 'text-warning',
    over: 'text-danger',
    unbudgeted: 'text-ink-muted'
} as const;

const tone = computed(() => TONES[health.value.status]);

const accessibleName = computed(
    () => `${props.category.name}, sobre anual, ${usage.value}% consumido. Editar`
);
</script>
