<!--
    Una banda de Pareto, en modo lectura.

    En un telefono esta pantalla se usa para una sola cosa: saber si el mes va
    bien. Por eso la fila responde eso y nada mas —cuanto se gasto, cuanto
    quedaba, de que color— y todo lo demas (meta contra configurado, las
    categorias, los sobres, mover una categoria de banda) vive un toque mas
    adentro.

    Es un enlace y no un boton: lleva a una URL a la que se puede volver, y el
    "atras" del sistema es la salida que el pulgar busca primero.
-->
<template>
    <router-link
        :to="to"
        class="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-gray-100 dark:active:bg-neutral-700/40 can-hover:hover:bg-gray-50 can-hover:dark:hover:bg-neutral-700/30"
        :aria-label="accessibleName">
        <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-3">
                <p class="truncate text-sm font-bold text-gray-900 dark:text-neutral-100">{{ name }}</p>
                <!--
                    `tabular-nums`: apilados uno debajo del otro, los montos de
                    tres bandas se comparan de un vistazo solo si los digitos
                    ocupan el mismo ancho.
                -->
                <span class="shrink-0 text-sm font-bold tabular-nums" :class="amountTone">
                    {{ formatCurrency(spent) }}
                </span>
            </div>

            <div
                class="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-neutral-700/80"
                role="progressbar"
                :aria-valuenow="Math.round(health.barWidth)"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="`Consumo de ${name}`">
                <div class="h-full transition-all duration-700 ease-out" :class="barTone"
                    :style="{ width: `${health.barWidth}%` }"></div>
            </div>

            <p class="mt-1.5 truncate text-xs text-gray-500 dark:text-neutral-400">
                <span :class="health.status === 'over' ? 'font-semibold text-red-600 dark:text-red-500' : ''">
                    {{ marginLabel }}
                </span>
                <template v-if="health.status !== 'unbudgeted'">
                    <span aria-hidden="true"> · </span>de {{ formatCurrency(budget) }}
                </template>
            </p>
        </div>

        <v-icon name="hi-chevron-right" class="shrink-0 text-gray-300 dark:text-neutral-600" aria-hidden="true" />
    </router-link>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { formatCurrency } from '@/utils/formatters';
import { describeBand } from '@/utils/paretoBand';

const props = defineProps<{
    /** Construida por la vista, que es la que conoce el filtro de periodo vigente. */
    to: RouteLocationRaw;
    name: string;
    budget: number;
    spent: number;
    percentageSpent: number;
}>();

const health = computed(() => describeBand(props.spent, props.budget, props.percentageSpent));

const BAR_TONES = {
    'on-track': 'bg-green-500',
    warning: 'bg-orange-500',
    over: 'bg-red-500',
    unbudgeted: 'bg-gray-300 dark:bg-neutral-600'
} as const;

const AMOUNT_TONES = {
    'on-track': 'text-gray-900 dark:text-neutral-100',
    warning: 'text-orange-600 dark:text-orange-500',
    over: 'text-red-600 dark:text-red-500',
    unbudgeted: 'text-gray-500 dark:text-neutral-400'
} as const;

const barTone = computed(() => BAR_TONES[health.value.status]);
const amountTone = computed(() => AMOUNT_TONES[health.value.status]);

/**
 * La respuesta en palabras, no en porcentaje. "Te quedan S/ 500" se entiende
 * sin hacer una cuenta; "75%" obliga a recordar contra que.
 */
const marginLabel = computed(() => {
    if (health.value.status === 'unbudgeted') return 'Sin presupuesto asignado';
    if (health.value.status === 'over') return `Te pasaste por ${formatCurrency(health.value.difference)}`;
    return `Te quedan ${formatCurrency(health.value.difference)}`;
});

/**
 * El enlace envuelve barra y texto suelto, asi que sin esto un lector de
 * pantalla anuncia el punto medio y el porcentaje de la barra como si fueran
 * parte del nombre.
 */
const accessibleName = computed(
    () => `${props.name}, ${formatCurrency(props.spent)} gastados. ${marginLabel.value}. Ver detalle`
);
</script>
