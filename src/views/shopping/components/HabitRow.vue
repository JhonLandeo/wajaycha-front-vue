<template>
    <li class="flex items-center justify-between gap-2 py-3">
        <div class="min-w-0 flex-1">
            <p class="break-words text-sm font-bold text-gray-900 dark:text-neutral-100">{{ name }}</p>
            <p class="text-sm text-gray-600 dark:text-neutral-300">
                {{ formatQuantity(habit.weekly_quantity, habit.unit) }} por semana
            </p>
        </div>
        <div class="flex shrink-0 items-center">
            <button type="button" :aria-label="`Editar ${name}`"
                class="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-neutral-400 dark:hover:bg-neutral-700"
                @click="emit('edit')">
                <v-icon name="fa-edit" scale="0.9" aria-hidden="true" />
            </button>
            <button type="button" :aria-label="`Eliminar ${name}`"
                class="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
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
