<template>
    <li class="flex items-center justify-between gap-2 py-3">
        <div class="min-w-0 flex-1">
            <p class="break-words text-sm font-bold text-ink">{{ name }}</p>
            <p class="text-sm text-ink-soft">
                {{ formatQuantity(habit.weekly_quantity, habit.unit) }} por semana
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
import type { IConsumptionHabit } from "@/interfaces/IShopping";
import { formatQuantity } from "@/utils/shoppingFormat";

const props = defineProps<{ habit: IConsumptionHabit }>();

const emit = defineEmits<{
    (e: 'edit'): void;
    (e: 'remove'): void;
}>();

const name = computed(() => props.habit.product?.name ?? `Producto #${props.habit.product_id}`);
</script>
