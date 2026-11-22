<!--
    El precio de una linea del plan. Presentacional: recibe la cotizacion y no
    decide nada, las reglas viven en `describePrice`.

    Tres casos distintos que no se parecen:
    - sin objeto `price` (backend viejo): no se dibuja nada, la fila queda como
      antes de que existieran los precios;
    - `unknown`: "sin precio", jamas un numero;
    - cotizacion: precio por unidad, costo, y SIEMPRE de donde salio.
-->
<template>
    <div v-if="view.kind !== 'absent'" class="text-right">
        <template v-if="compact">
            <p v-if="view.kind === 'unknown'" class="text-xs italic text-ink-muted">
                {{ view.label }}
            </p>
            <template v-else>
                <p class="text-sm font-bold tabular-nums text-ink">{{ view.cost }}</p>
                <p class="truncate text-2xs tabular-nums text-ink-muted" :title="view.attribution ?? undefined">
                    {{ view.unitPrice }} / {{ unit }}<template v-if="view.attribution"> · {{ view.attribution }}</template>
                </p>
                <p v-if="view.stale" class="truncate text-2xs font-semibold text-warning">
                    <span aria-hidden="true">⚠</span> Precio del {{ view.staleDate }}
                </p>
            </template>
        </template>

        <template v-else>
            <p v-if="view.kind === 'unknown'" class="text-sm italic text-ink-muted">
                {{ view.label }}
            </p>

            <template v-else>
                <p v-if="view.cost" class="text-base font-bold tabular-nums text-ink">
                    {{ view.cost }}
                </p>
                <p class="text-xs tabular-nums text-ink-muted">
                    {{ view.unitPrice }} / {{ unit }}
                </p>
                <p v-if="view.stale" class="text-xs font-semibold text-warning">
                    <span aria-hidden="true">⚠</span> Precio del {{ view.staleDate }}, puede haber cambiado
                </p>
                <p v-if="view.attribution" class="text-xs text-ink-muted">
                    {{ view.attribution }}
                </p>

                <div v-if="view.alternative" class="mt-1 border-t border-dashed border-line pt-1 border-line">
                    <p class="text-xs tabular-nums text-ink-muted">
                        Otra fuente: {{ view.alternative.unitPrice }} / {{ unit }}
                    </p>
                    <p v-if="view.alternative.stale" class="text-xs font-semibold text-warning">
                        <span aria-hidden="true">⚠</span> Precio del {{ view.alternative.staleDate }}, puede haber cambiado
                    </p>
                    <p v-if="view.alternative.attribution" class="text-xs text-ink-muted">
                        {{ view.alternative.attribution }}
                    </p>
                </div>
            </template>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { ILinePrice, ShoppingUnit } from "@/interfaces/IShopping";
import { describePrice } from "@/utils/shoppingFormat";

const props = withDefaults(defineProps<{
    price?: ILinePrice | null;
    unit: ShoppingUnit;
    compact?: boolean;
}>(), {
    compact: false
});

const view = computed(() => describePrice(props.price));
</script>
