<!--
    Una categoria dentro de una banda, ordenada por lo que se gasto en ella.

    Fila y no tarjeta: acá el trabajo es recorrer la lista buscando la que
    explica el gasto, no contemplar una de a una. El porcentaje que muestra es
    la porcion del gasto DE LA BANDA, no del ingreso ni del presupuesto: es la
    cifra que contesta "¿esta es la que me esta costando?".
-->
<template>
    <button type="button"
        class="flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-gray-100 dark:active:bg-neutral-700/40 can-hover:hover:bg-gray-50 can-hover:dark:hover:bg-neutral-700/30"
        :aria-label="accessibleName" @click="emit('select')">
        <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">
                {{ ranked.category.name }}
            </p>
            <p class="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">{{ ranked.share }}% del gasto</p>
        </div>

        <!--
            El presupuesto va debajo del monto y no en la linea de abajo a la
            izquierda: ahi el renglon se partia en dos en 360 px y cada fila
            crecia a cuatro lineas. Apilado a la derecha, gastado y presupuesto
            quedan uno sobre otro, que es como se comparan.
        -->
        <div class="shrink-0 text-right">
            <p class="text-sm font-bold tabular-nums" :class="tone">
                {{ formatCurrency(ranked.category.spent) }}
            </p>
            <p class="mt-0.5 text-[11px] tabular-nums text-gray-400 dark:text-neutral-500">
                de {{ formatCurrency(ranked.category.budget_in_window) }}
            </p>
        </div>

        <v-icon name="hi-chevron-right" class="shrink-0 text-gray-300 dark:text-neutral-600" aria-hidden="true" />
    </button>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { formatCurrency } from '@/utils/formatters';
import { describeBand, usagePercentage, type RankedCategory } from '@/utils/paretoBand';

const props = defineProps<{ ranked: RankedCategory }>();

const emit = defineEmits<{ select: [] }>();

/**
 * La misma regla de color que la banda, aplicada a la categoria contra su
 * propio presupuesto de la ventana. Sin esto una categoria reventada se ve
 * igual que una que va sobrada.
 */
const health = computed(() =>
    describeBand(
        props.ranked.category.spent,
        props.ranked.category.budget_in_window,
        usagePercentage(props.ranked.category.spent, props.ranked.category.budget_in_window)
    )
);

const TONES = {
    'on-track': 'text-gray-900 dark:text-neutral-100',
    warning: 'text-orange-600 dark:text-orange-500',
    over: 'text-red-600 dark:text-red-500',
    unbudgeted: 'text-gray-500 dark:text-neutral-400'
} as const;

const tone = computed(() => TONES[health.value.status]);

const accessibleName = computed(
    () =>
        `${props.ranked.category.name}, ${formatCurrency(props.ranked.category.spent)} gastados, ` +
        `${props.ranked.share}% del gasto de la banda. Editar`
);
</script>
