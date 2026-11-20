<!--
    Tendencia del precio mayorista. Es una pista, no un precio: por eso es una
    etiqueta con su propio nombre y nunca lleva un monto en soles.
-->
<template>
    <span v-if="view"
        class="inline-flex min-h-6 items-center rounded-full px-2.5 text-xs font-semibold"
        :class="chipClass"
        :aria-label="view.ariaLabel">
        {{ view.text }}
    </span>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IWholesaleTrend } from "@/interfaces/IShopping";
import { describeTrend } from "@/utils/shoppingFormat";

const props = defineProps<{ trend?: IWholesaleTrend | null }>();

const view = computed(() => describeTrend(props.trend));

// Subir es malo para quien compra: el color sigue al bolsillo, no al grafico.
const chipClass = computed(() => {
    if (view.value?.direction === 'up') return 'bg-danger/10 text-danger bg-danger/10 text-danger';
    if (view.value?.direction === 'down') return 'bg-success/10 text-action-strong bg-success/10 ';
    return 'bg-surface-hover text-ink-soft bg-surface-hover text-ink-soft';
});
</script>
