<!--
    Un producto de la compra como tarjeta de bento: la marca, el nombre, la
    cantidad, la tendencia y el precio viven en bloques separados. Toda la
    tarjeta es el objetivo táctil del check-off; el checkbox sigue siendo el
    control accesible.
-->
<template>
    <li class="min-w-0">
        <label class="card flex h-full cursor-pointer flex-col gap-3 p-3 transition-colors"
            :class="line.checked ? 'border-action bg-action/5' : 'hover:border-action/40'">
            <div class="flex items-start gap-2">
                <input type="checkbox" class="mt-0.5 h-5 w-5 shrink-0 accent-action" :checked="line.checked ?? false"
                    :aria-label="`Marcar ${line.product_name}`" @change="emit('toggle', line)" />

                <div class="min-w-0 flex-1" :class="line.checked ? 'opacity-60 line-through' : ''">
                    <p v-if="aisle" class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ aisle }}</p>
                    <p class="break-words text-sm font-bold text-ink">{{ line.product_name }}</p>
                    <p class="text-sm text-ink-soft">Comprar {{ quantity }}</p>
                </div>
            </div>

            <TrendChip v-if="line.wholesale_trend" :trend="line.wholesale_trend" />

            <div v-if="line.price !== undefined && line.price !== null"
                class="mt-auto border-t border-line-soft pt-2">
                <LinePrice :price="line.price" :unit="line.unit" align="left" />
            </div>

            <p v-if="line.checked" class="text-2xs font-bold uppercase tracking-wider text-action-strong">
                En el carrito
            </p>
        </label>
    </li>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IPlanLine } from "@/interfaces/IShopping";
import { formatQuantity } from "@/utils/shoppingFormat";
import LinePrice from "@/views/shopping/components/LinePrice.vue";
import TrendChip from "@/views/shopping/components/TrendChip.vue";

const props = defineProps<{ line: IPlanLine; aisle?: string }>();

const emit = defineEmits<{
    (e: 'toggle', line: IPlanLine): void;
}>();

const quantity = computed(() => formatQuantity(props.line.to_buy_quantity, props.line.unit));
</script>
