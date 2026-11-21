<!--
    Una linea de la lista de compras como fila de mercado: toda la fila es el
    objetivo tactil del check-off, el nombre y la cantidad mandan y el precio
    queda como informacion secundaria a la derecha. `min-w-0` + `break-words`
    para que un nombre largo no empuje la fila mas ancho que 360 px.
-->
<template>
    <li>
        <label class="flex cursor-pointer items-start gap-3 py-3">
            <span class="flex min-h-11 min-w-11 shrink-0 items-center justify-center">
                <input type="checkbox" class="h-5 w-5 accent-action" :checked="line.checked ?? false"
                    :aria-label="`Marcar ${line.product_name}`" @change="emit('toggle', line)" />
            </span>

            <div class="min-w-0 flex-1" :class="line.checked ? 'opacity-60 line-through' : ''">
                <p class="break-words text-sm font-bold text-ink">
                    {{ line.product_name }}
                </p>
                <p class="text-sm text-ink-soft">
                    Comprar {{ quantity }}
                </p>
                <TrendChip v-if="line.wholesale_trend" :trend="line.wholesale_trend" class="mt-1" />
            </div>

            <LinePrice :price="line.price" :unit="line.unit" class="min-w-0 max-w-[55%] shrink-0"
                :class="line.checked ? 'opacity-60' : ''" />
        </label>
    </li>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IPlanLine } from "@/interfaces/IShopping";
import { formatQuantity } from "@/utils/shoppingFormat";
import LinePrice from "@/views/shopping/components/LinePrice.vue";
import TrendChip from "@/views/shopping/components/TrendChip.vue";

const props = defineProps<{ line: IPlanLine }>();

const emit = defineEmits<{
    (e: 'toggle', line: IPlanLine): void;
}>();

const quantity = computed(() => formatQuantity(props.line.to_buy_quantity, props.line.unit));
</script>
