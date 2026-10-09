<!--
    Una linea de la lista de compras: fila, no tabla. El nombre y la cantidad a
    la izquierda, el bloque de precio a la derecha; `min-w-0` + `break-words`
    para que un nombre largo no empuje la fila mas ancho que 360 px.
-->
<template>
    <li class="flex items-start justify-between gap-3 py-3">
        <div class="min-w-0 flex-1">
            <p class="break-words text-sm font-bold text-gray-900 dark:text-neutral-100">
                {{ line.product_name }}
            </p>
            <p class="text-sm text-gray-600 dark:text-neutral-300">
                Comprar {{ quantity }}
            </p>
            <TrendChip v-if="line.wholesale_trend" :trend="line.wholesale_trend" class="mt-1" />
        </div>
        <LinePrice :price="line.price" :unit="line.unit" class="min-w-0 max-w-[55%] shrink-0" />
    </li>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IPlanLine } from "@/interfaces/IShopping";
import { formatQuantity } from "@/utils/shoppingFormat";
import LinePrice from "@/views/shopping/components/LinePrice.vue";
import TrendChip from "@/views/shopping/components/TrendChip.vue";

const props = defineProps<{ line: IPlanLine }>();

const quantity = computed(() => formatQuantity(props.line.to_buy_quantity, props.line.unit));
</script>
