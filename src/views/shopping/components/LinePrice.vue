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
        <p v-if="view.kind === 'unknown'" class="text-sm italic text-gray-500 dark:text-neutral-400">
            {{ view.label }}
        </p>

        <template v-else>
            <p v-if="view.cost" class="text-base font-bold tabular-nums text-gray-900 dark:text-neutral-100">
                {{ view.cost }}
            </p>
            <p class="text-xs tabular-nums text-gray-500 dark:text-neutral-400">
                {{ view.unitPrice }} / {{ unit }}
            </p>
            <p v-if="view.stale" class="text-xs font-semibold text-amber-600 dark:text-amber-500">
                <span aria-hidden="true">⚠</span> Precio del {{ view.staleDate }}, puede haber cambiado
            </p>
            <p v-if="view.attribution" class="text-xs text-gray-500 dark:text-neutral-400">
                {{ view.attribution }}
            </p>

            <div v-if="view.alternative" class="mt-1 border-t border-dashed border-gray-200 pt-1 dark:border-neutral-700">
                <p class="text-xs tabular-nums text-gray-500 dark:text-neutral-400">
                    Otra fuente: {{ view.alternative.unitPrice }} / {{ unit }}
                </p>
                <p v-if="view.alternative.stale" class="text-xs font-semibold text-amber-600 dark:text-amber-500">
                    <span aria-hidden="true">⚠</span> Precio del {{ view.alternative.staleDate }}, puede haber cambiado
                </p>
                <p v-if="view.alternative.attribution" class="text-xs text-gray-500 dark:text-neutral-400">
                    {{ view.alternative.attribution }}
                </p>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { ILinePrice, ShoppingUnit } from "@/interfaces/IShopping";
import { describePrice } from "@/utils/shoppingFormat";

const props = defineProps<{
    price?: ILinePrice | null;
    unit: ShoppingUnit;
}>();

const view = computed(() => describePrice(props.price));
</script>
