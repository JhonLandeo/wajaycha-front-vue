<!--
    El techo de la lista de compras en sus tres estados, que no se parecen:

    - unlinked: nadie eligio categoria. Se invita a elegir; no hay monto.
    - unbudgeted: hay categoria pero sin presupuesto. Se explica; JAMAS S/ 0,
      porque cero es un techo y esto es la ausencia de uno.
    - set: barra de gasto y, si la hay, la comparacion con el estimado. Si el
      estimado es parcial la comparacion se dice cota inferior.
-->
<template>
    <section class="card p-4" aria-label="Techo de compras">
        <template v-if="ceilingState === 'unlinked'">
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Aún no tienes un techo para tus compras</p>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Elige la categoría de gasto con la que se compara tu lista.
            </p>
            <button type="button" class="btn-primary mt-3 min-h-[44px] w-full sm:w-auto" @click="emit('choose')">
                Elegir categoría
            </button>
        </template>

        <template v-else-if="ceilingState === 'unbudgeted'">
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">
                {{ categoryName ?? 'La categoría elegida' }} no tiene un presupuesto
            </p>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Sin un presupuesto no hay techo contra el que comparar la lista. Defínelo en esa categoría o elige otra.
            </p>
            <button type="button" class="btn-outline mt-3 min-h-[44px] w-full sm:w-auto" @click="emit('choose')">
                Cambiar categoría
            </button>
        </template>

        <template v-else-if="ceiling">
            <div class="flex items-start justify-between gap-3">
                <p class="min-w-0 break-words text-sm font-bold text-gray-900 dark:text-neutral-100">
                    {{ ceiling.category_name }}
                </p>
                <button type="button"
                    class="min-h-[44px] shrink-0 px-2 text-sm font-bold text-primaryDeep hover:underline dark:text-primary"
                    @click="emit('choose')">
                    Cambiar categoría
                </button>
            </div>

            <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-700" role="progressbar"
                aria-label="Gastado del techo" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent">
                <div class="h-full rounded-full" :style="{ width: `${percent}%` }"
                    :class="ceiling.is_exceeded ? 'bg-red-500' : 'bg-primaryDeep dark:bg-primary'"></div>
            </div>

            <p class="mt-2 text-sm tabular-nums text-gray-600 dark:text-neutral-300">
                Gastado {{ formatMoney(ceiling.spent) }} de {{ formatMoney(ceiling.amount) }}
            </p>
            <p v-if="ceiling.is_exceeded" class="text-sm font-bold text-red-600 dark:text-red-400">
                Superaste el techo por {{ formatMoney(ceiling.overspend) }}
            </p>
            <p v-else class="text-sm font-bold tabular-nums text-gray-900 dark:text-neutral-100">
                Te quedan {{ formatMoney(ceiling.remaining) }}
            </p>

            <div v-if="comparison.kind !== 'none'" class="mt-3 border-t border-gray-100 pt-3 dark:border-neutral-700">
                <p class="text-sm font-semibold tabular-nums"
                    :class="comparison.kind === 'exceeds' ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-neutral-100'">
                    {{ comparison.text }}
                </p>
                <p v-if="comparison.partialNote" class="text-xs font-semibold text-amber-600 dark:text-amber-500">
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

const props = defineProps<{
    ceilingState: CeilingState;
    ceiling?: ICeilingReading | null;
    estimate?: IPlanEstimate | null;
    /** Names the category when the plan carries no reading (an unbudgeted one). */
    categoryName?: string | null;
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
