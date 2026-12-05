<!--
    Un item de la despensa como fila. Un item vencido SIGUE en la lista: lo que
    ya no sirve se ve y se decide, no desaparece sin avisar.
-->
<template>
    <li
        class="group flex h-full flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm transition-shadow hover:shadow-md">
        <div class="min-w-0">
            <p class="break-words text-sm font-bold text-ink">{{ name }}</p>
            <p class="mt-0.5 text-xs text-ink-soft">{{ formatQuantity(item.quantity, item.unit) }} · {{ acquisitionLabel(item.acquisition_source) }}</p>
            <p v-if="expiryDate" class="mt-1 text-xs" :class="expired ? 'text-danger' : 'text-ink-muted'">
                <span v-if="expired" class="mr-1 rounded-full bg-danger/10 px-2 py-0.5 font-bold">vencido</span>
                {{ expired ? 'Venció' : 'Vence' }} el {{ expiryDate }}
            </p>
            <p v-if="item.note" class="mt-1 line-clamp-2 text-xs text-ink-faint">{{ item.note }}</p>
        </div>
        <div class="flex items-center justify-end gap-1">
            <button type="button" :aria-label="`Editar ${name}`"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                @click="emit('edit')">
                <v-icon name="fa-edit" scale="0.8" aria-hidden="true" />
            </button>
            <button type="button" :aria-label="`Eliminar ${name}`"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-danger transition-colors hover:bg-danger/10"
                @click="emit('remove')">
                <v-icon name="fa-trash-alt" scale="0.8" aria-hidden="true" />
            </button>
        </div>
    </li>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { IPantryItem } from "@/interfaces/IShopping";
import { acquisitionLabel, formatDayMonth, formatQuantity, isExpired } from "@/utils/shoppingFormat";

const props = defineProps<{
    item: IPantryItem;
    /** `YYYY-MM-DD` in Lima, passed in so a row never reads the clock. */
    today: string;
}>();

const emit = defineEmits<{
    (e: 'edit'): void;
    (e: 'remove'): void;
}>();

const name = computed(() => props.item.product?.name ?? `Producto #${props.item.product_id}`);
const expiryDate = computed(() => formatDayMonth(props.item.expires_on));
const expired = computed(() => isExpired(props.item.expires_on, props.today));
</script>
