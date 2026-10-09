<!--
    Tendencia del precio mayorista. Es una pista, no un precio: por eso es una
    etiqueta con su propio nombre y nunca lleva un monto en soles.
-->
<template>
    <span v-if="view"
        class="inline-flex min-h-[24px] items-center rounded-full px-2.5 text-xs font-semibold"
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
    if (view.value?.direction === 'up') return 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400';
    if (view.value?.direction === 'down') return 'bg-green-50 text-primaryDarker dark:bg-green-900/20 dark:text-primary';
    return 'bg-gray-100 text-gray-600 dark:bg-neutral-700 dark:text-neutral-300';
});
</script>
