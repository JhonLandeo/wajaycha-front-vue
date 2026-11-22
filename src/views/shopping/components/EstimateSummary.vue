<!--
    El total estimado de la lista. Un total parcial se dice parcial y cuenta lo
    que deja fuera: presentarlo como completo haria creer que la compra costara
    menos de lo que costara. Sin ninguna linea con precio no hay total que
    mostrar, y "sin estimado" ocupa el lugar de un S/ 0.00 que seria mentira.
-->
<template>
    <section v-if="view.kind !== 'none'"
        :class="bare ? 'flex items-center justify-between gap-3' : 'card flex items-center justify-between gap-3 p-4'"
        aria-label="Estimado de la compra">
        <p class="text-sm font-semibold text-ink-soft">Total estimado</p>

        <p v-if="view.kind === 'unestimated'" class="text-base font-bold italic text-ink-muted">
            {{ view.label }}
        </p>

        <div v-else class="text-right">
            <p class="text-xl font-black tabular-nums text-ink">{{ view.total }}</p>
            <p v-if="view.kind === 'partial'" class="text-xs font-semibold text-warning">
                {{ view.note }}
            </p>
        </div>
    </section>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IPlanEstimate } from "@/interfaces/IShopping";
import { describeEstimate } from "@/utils/shoppingFormat";

const props = defineProps<{ estimate?: IPlanEstimate | null; bare?: boolean }>();

const view = computed(() => describeEstimate(props.estimate));
</script>
