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
        class="flex min-h-20 w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-surface-hover can-hover:hover:bg-surface-hover"
        :aria-label="accessibleName">
        <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-3">
                <p class="truncate text-sm font-bold text-ink">{{ name }}</p>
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
                class="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-hover"
                role="progressbar"
                :aria-valuenow="Math.round(health.barWidth)"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="`Consumo de ${name}`">
                <div class="h-full transition-all duration-700 ease-out" :class="barTone"
                    :style="{ width: `${health.barWidth}%` }"></div>
            </div>

            <p class="mt-1.5 truncate text-xs text-ink-muted">
                <span :class="health.status === 'over' ? 'font-semibold text-danger' : ''">
                    {{ marginLabel }}
                </span>
                <template v-if="health.status !== 'unbudgeted'">
                    <span aria-hidden="true"> · </span>de {{ formatCurrency(budget) }}
                </template>
            </p>
        </div>

        <v-icon name="hi-chevron-right" class="shrink-0 text-ink-faint" aria-hidden="true" />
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
    'on-track': 'bg-success',
    warning: 'bg-warning',
    over: 'bg-danger',
    unbudgeted: 'bg-line-strong'
} as const;

const AMOUNT_TONES = {
    'on-track': 'text-ink',
    warning: 'text-warning',
    over: 'text-danger',
    unbudgeted: 'text-ink-muted'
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
