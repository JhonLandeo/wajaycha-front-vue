<!--
    Lo que la despensa ya cubre. Cerrado por defecto: es informacion de apoyo y
    no debe empujar la lista de compras fuera de la pantalla. Sin precios, por
    contrato: no se compra.
-->
<template>
    <section v-if="items.length > 0" class="mt-6">
        <button type="button" :aria-expanded="open" :aria-controls="panelId"
            class="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-1 text-left text-sm font-bold text-ink-soft hover:text-ink text-ink-soft hover:text-ink"
            @click="open = !open">
            <span>Cubierto ({{ items.length }})</span>
            <v-icon name="hi-chevron-down" scale="0.9" aria-hidden="true"
                :class="open ? 'rotate-180' : ''" class="transition-transform" />
        </button>

        <ul v-if="open" :id="panelId" class="divide-y divide-line-soft">
            <li v-for="item in items" :key="item.product_id" class="flex items-start justify-between gap-3 py-2.5">
                <p class="min-w-0 break-words text-sm text-ink">{{ item.product_name }}</p>
                <p class="shrink-0 text-sm text-ink-muted">
                    Tienes {{ formatQuantity(item.available_quantity, item.unit) }} de
                    {{ formatQuantity(item.needed_quantity, item.unit) }}
                </p>
            </li>
        </ul>
    </section>
</template>

<script lang="ts" setup>
import { ref, useId } from "vue";
import type { ICoveredLine } from "@/interfaces/IShopping";
import { formatQuantity } from "@/utils/shoppingFormat";

defineProps<{ items: ICoveredLine[] }>();

const open = ref(false);
const panelId = useId();
</script>
