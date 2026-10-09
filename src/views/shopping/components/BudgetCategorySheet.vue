<!--
    Elegir la categoria que pone el techo. Es una decision, asi que vive en una
    hoja que sube desde abajo (BaseBottomSheet) y no en un modal. Elegir y
    confirmar son dos pasos: tocar una fila no guarda nada.
-->
<template>
    <BaseBottomSheet title="Elegir categoría"
        description="Es el techo con el que se compara tu lista de compras." @close="emit('close')">
        <p v-if="loading" role="status" class="py-4 text-sm text-gray-500 dark:text-neutral-400">
            Cargando categorías…
        </p>

        <div v-else-if="error" class="py-4">
            <p role="alert" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
            <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="emit('retry')">Reintentar</button>
        </div>

        <p v-else-if="categories.length === 0" class="py-4 text-sm text-gray-500 dark:text-neutral-400">
            No tienes categorías de gasto todavía.
        </p>

        <ul v-else role="radiogroup" aria-label="Categorías de gasto" class="space-y-2 pb-2">
            <li v-for="category in categories" :key="category.id">
                <button type="button" role="radio" :aria-checked="category.id === selectedId" :disabled="saving"
                    class="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 text-left text-sm transition-colors disabled:opacity-50"
                    :class="category.id === selectedId
                        ? 'border-primary bg-primary/10 font-bold text-primaryDeep dark:text-primary'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-700/50'"
                    @click="selectedId = category.id">
                    <span class="truncate">{{ category.name }}</span>
                    <v-icon v-if="category.id === selectedId" name="ri-checkbox-circle-line" scale="0.9"
                        aria-hidden="true" />
                </button>
            </li>
        </ul>

        <template #actions>
            <button type="button"
                class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="saving || selectedId === null" @click="confirm">
                {{ saving ? 'Guardando…' : 'Confirmar' }}
            </button>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref } from "vue";
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import type { ICategory } from "@/interfaces/ICategory";

const props = defineProps<{
    categories: ICategory[];
    loading: boolean;
    error: string | null;
    saving: boolean;
    currentId: number | null;
}>();

const emit = defineEmits<{
    (e: 'close'): void;
    (e: 'retry'): void;
    (e: 'save', categoryId: number): void;
}>();

const selectedId = ref<number | null>(props.currentId);

const confirm = () => {
    if (selectedId.value !== null) {
        emit('save', selectedId.value);
    }
};
</script>
