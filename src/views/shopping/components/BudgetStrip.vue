<!--
    El techo de la lista de compras en sus tres estados, que no se parecen:

    - unlinked: nadie eligio categoria. Se invita a elegir; no hay monto.
    - unbudgeted: hay categoria pero sin presupuesto. Se explica; JAMAS S/ 0,
      porque cero es un techo y esto es la ausencia de uno.
    - set: barra de gasto y, si la hay, la comparacion con el estimado. Si el
      estimado es parcial la comparacion se dice cota inferior.
-->
<template>
    <section :class="bare ? '' : 'card p-4'" aria-label="Techo de compras">
        <template v-if="ceilingState === 'unlinked'">
            <p class="text-sm font-bold text-ink">Aún no tienes un techo para tus compras</p>
            <p class="mt-1 text-sm text-ink-muted">
                Elige la categoría de gasto con la que se compara tu lista.
            </p>
            <Button type="button" class="mt-3 min-h-11 w-full sm:w-auto" @click="emit('choose')">
                Elegir categoría
            </Button>
        </template>

        <template v-else-if="ceilingState === 'unbudgeted'">
            <p class="text-sm font-bold text-ink">
                {{ categoryName ?? 'La categoría elegida' }} no tiene un presupuesto
            </p>
            <p class="mt-1 text-sm text-ink-muted">
                Sin un presupuesto no hay techo contra el que comparar la lista. Defínelo en esa categoría o elige otra.
            </p>
            <Button variant="outline" type="button" class="mt-3 min-h-11 w-full sm:w-auto" @click="emit('choose')">
                Cambiar categoría
            </Button>
        </template>

        <template v-else-if="ceiling">
            <div class="flex items-start justify-between gap-3">
                <p class="min-w-0 break-words text-sm font-bold text-ink">
                    {{ ceiling.category_name }}
                </p>
                <button type="button"
                    class="min-h-11 shrink-0 px-2 text-sm font-bold text-action-strong hover:underline "
                    @click="emit('choose')">
                    Cambiar categoría
                </button>
            </div>

            <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-hover" role="progressbar"
                aria-label="Gastado del techo" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent">
                <div class="h-full rounded-full" :style="{ width: `${percent}%` }"
                    :class="ceiling.is_exceeded ? 'bg-danger/100' : 'bg-action-strong bg-action'"></div>
            </div>

            <p class="mt-2 text-sm tabular-nums text-ink-soft">
                Gastado {{ formatMoney(ceiling.spent) }} de {{ formatMoney(ceiling.amount) }}
            </p>
            <p v-if="ceiling.is_exceeded" class="text-sm font-bold text-danger">
                Superaste el techo por {{ formatMoney(ceiling.overspend) }}
            </p>
            <p v-else class="text-sm font-bold tabular-nums text-ink">
                Te quedan {{ formatMoney(ceiling.remaining) }}
            </p>

            <div v-if="comparison.kind !== 'none'" class="mt-3 border-t border-line-soft pt-3 border-line">
                <p class="text-sm font-semibold tabular-nums"
                    :class="comparison.kind === 'exceeds' ? 'text-danger' : 'text-ink'">
                    {{ comparison.text }}
                </p>
                <p v-if="comparison.partialNote" class="text-xs font-semibold text-warning">
                    {{ comparison.partialNote }}
                </p>
            </div>
        </template>
    </section>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { CeilingState, ICeilingReading, IPlanEstimate } from "@/interfaces/IShopping";
import { describeComparison, formatMoney } from "@/utils/shoppingFormat";
import Button from "@/components/Button.vue";

const props = defineProps<{
    ceilingState: CeilingState;
    ceiling?: ICeilingReading | null;
    estimate?: IPlanEstimate | null;
    /** Names the category when the plan carries no reading (an unbudgeted one). */
    categoryName?: string | null;
    /** Inside a larger summary: no card wrapper or padding of its own. */
    bare?: boolean;
}>();

const emit = defineEmits<{ (e: 'choose'): void }>();

const comparison = computed(() => describeComparison(props.estimate));

const percent = computed(() => {
    const ceiling = props.ceiling;

    return ceiling && ceiling.amount > 0
        ? Math.min(100, Math.round((ceiling.spent / ceiling.amount) * 100))
        : 0;
});
</script>
