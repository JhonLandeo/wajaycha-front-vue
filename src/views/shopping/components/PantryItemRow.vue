<!--
    Un item de la despensa como fila. Un item vencido SIGUE en la lista: lo que
    ya no sirve se ve y se decide, no desaparece sin avisar.
-->
<template>
    <li class="flex items-center justify-between gap-2 py-3">
        <div class="min-w-0 flex-1">
            <p class="break-words text-sm font-bold text-ink">{{ name }}</p>
            <p class="text-sm text-ink-soft">
                {{ formatQuantity(item.quantity, item.unit) }} · {{ acquisitionLabel(item.acquisition_source) }}
            </p>
            <p v-if="expiryDate" class="text-xs" :class="expired ? 'text-danger' : 'text-ink-muted'">
                <span v-if="expired" class="mr-1 rounded-full bg-danger/10 px-2 py-0.5 font-bold bg-danger/10">vencido</span>
                {{ expired ? 'Venció' : 'Vence' }} el {{ expiryDate }}
            </p>
        </div>
        <div class="flex shrink-0 items-center">
            <button type="button" :aria-label="`Editar ${name}`"
                class="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover text-ink-muted hover:bg-surface-hover"
                @click="emit('edit')">
                <v-icon name="fa-edit" scale="0.9" aria-hidden="true" />
            </button>
            <button type="button" :aria-label="`Eliminar ${name}`"
                class="inline-flex h-11 w-11 items-center justify-center rounded-lg text-danger hover:bg-danger/10 text-danger hover:bg-danger/10"
                @click="emit('remove')">
                <v-icon name="fa-trash-alt" scale="0.9" aria-hidden="true" />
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
