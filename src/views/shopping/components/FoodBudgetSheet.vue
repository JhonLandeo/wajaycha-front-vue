<template>
    <BaseBottomSheet title="Presupuesto de comida"
        description="Monto mensual y categorías que cuentan como comida para casa." @close="emit('close')">
        <p v-if="loading" role="status" class="py-4 text-sm text-gray-500 dark:text-neutral-400">
            Cargando categorías…
        </p>

        <div v-else-if="error" class="py-4">
            <p role="alert" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
            <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="emit('retry')">Reintentar</button>
        </div>

        <p v-else-if="topLevel.length === 0" class="py-4 text-sm text-gray-500 dark:text-neutral-400">
            No tienes categorías de gasto todavía.
        </p>

        <div v-else class="space-y-5 pb-2">
            <div>
                <label :for="amountId" class="mb-1.5 block text-sm font-bold text-gray-900 dark:text-neutral-100">
                    Presupuesto mensual
                </label>
                <input :id="amountId" v-model.number="amount" type="number" inputmode="decimal" min="0" step="0.01"
                    class="form-input min-h-[48px] w-full rounded-xl text-lg font-bold tabular-nums" />
                <div class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-neutral-400">
                    <span>Sugerido según tus categorías: <strong class="tabular-nums">{{ formatMoney(suggested) }}</strong></span>
                    <button v-if="suggested > 0" type="button" class="font-bold text-primaryDeep hover:underline dark:text-primary"
                        @click="amount = suggested">
                        Usar sugerido
                    </button>
                </div>
            </div>

            <div>
                <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Categorías que cuentan</p>
                <p class="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">
                    Si eliges una categoría padre, sus subcategorías entran automáticamente.
                </p>

                <ul class="mt-3 space-y-2">
                    <li v-for="category in topLevel" :key="category.id">
                        <label
                            class="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm transition-colors"
                            :class="selectedIds.includes(category.id)
                                ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary'
                                : 'border-gray-200 text-gray-700 dark:border-neutral-700 dark:text-neutral-300'">
                            <input type="checkbox" :checked="selectedIds.includes(category.id)" :disabled="saving"
                                class="h-4 w-4 shrink-0 accent-primary"
                                @change="toggleCategory(category)" />
                            <span class="min-w-0 flex-1">
                                <span class="block truncate font-semibold">{{ category.name }}</span>
                                <span v-if="childrenCount(category.id) > 0" class="block text-[11px] text-gray-400">
                                    Incluye {{ childrenCount(category.id) }} {{ childrenCount(category.id) === 1 ? 'subcategoría' : 'subcategorías' }}
                                </span>
                            </span>
                        </label>
                    </li>
                </ul>
            </div>

            <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
                Día de compra
                <select v-model.number="shoppingDay" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
                    <option v-for="day in SHOPPING_DAYS" :key="day.value" :value="day.value">{{ day.label }}</option>
                </select>
            </label>

            <p class="rounded-xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
                Solo incluye comida para casa: mercado, verdulería, carnicería y alimentos del supermercado.
                No incluye restaurantes, delivery, limpieza ni cuidado personal.
            </p>
        </div>

        <template #actions>
            <button type="button"
                class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="saving || topLevel.length === 0 || selectedIds.length === 0 || amount === '' || Number(amount) < 0"
                @click="confirm">
                {{ saving ? 'Guardando…' : 'Guardar presupuesto' }}
            </button>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref, useId, watch } from "vue";
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import type { ICategory } from "@/interfaces/ICategory";
import type { IFoodBudget, IFoodBudgetPayload } from "@/interfaces/IShopping";
import { formatMoney } from "@/utils/shoppingFormat";

const props = defineProps<{
    budget: IFoodBudget | null;
    categories: ICategory[];
    loading: boolean;
    error: string | null;
    saving: boolean;
}>();

const emit = defineEmits<{
    (e: 'close'): void;
    (e: 'retry'): void;
    (e: 'save', payload: IFoodBudgetPayload): void;
}>();

const SHOPPING_DAYS = [
    { value: 1, label: 'Lunes' },
    { value: 2, label: 'Martes' },
    { value: 3, label: 'Miércoles' },
    { value: 4, label: 'Jueves' },
    { value: 5, label: 'Viernes' },
    { value: 6, label: 'Sábado' },
    { value: 7, label: 'Domingo' }
];

const amountId = useId();

const byId = computed(() => new Map(props.categories.map((category) => [category.id, category])));

const topLevelIdFor = (categoryId: number): number => {
    let current = byId.value.get(categoryId);
    const seen = new Set<number>();

    while (current && current.parent_id !== null && current.parent_id !== undefined) {
        if (seen.has(current.id)) break;
        seen.add(current.id);
        const parent = byId.value.get(current.parent_id);
        if (!parent) break;
        current = parent;
    }

    return current?.id ?? categoryId;
};

const selectedIds = ref<number[]>(
    Array.from(new Set((props.budget?.category_ids ?? []).map(topLevelIdFor)))
);
const amount = ref<number | ''>(props.budget?.monthly_amount ?? 0);
const shoppingDay = ref<number>(props.budget?.shopping_day ?? 7);

const topLevel = computed(() =>
    props.categories
        .filter((category) => category.type === 'expense')
        .filter((category) => category.parent_id === null || category.parent_id === undefined)
        .sort((a, b) => a.name.localeCompare(b.name))
);

watch(() => props.categories, () => {
    if (props.categories.length === 0) return;

    const mapped = Array.from(new Set(selectedIds.value.map(topLevelIdFor)));
    if (mapped.join(',') !== selectedIds.value.join(',')) {
        selectedIds.value = mapped;
    }
});

const childrenOf = (parentId: number) =>
    props.categories.filter((category) => category.parent_id === parentId);

const childrenCount = (parentId: number) => childrenOf(parentId).length;

const suggested = computed(() => {
    const total = selectedIds.value.reduce((sum, id) => {
        const category = props.categories.find((candidate) => candidate.id === id);
        if (!category) return sum;

        const own = Number(category.monthly_budget) || 0;
        if (own > 0) return sum + own;

        return sum + childrenOf(id).reduce((childSum, child) => childSum + (Number(child.monthly_budget) || 0), 0);
    }, 0);

    return Math.round(total * 100) / 100;
});

const toggleCategory = (category: ICategory) => {
    selectedIds.value = selectedIds.value.includes(category.id)
        ? selectedIds.value.filter((id) => id !== category.id)
        : [...selectedIds.value, category.id];

    if (amount.value === 0 || amount.value === '') {
        amount.value = suggested.value;
    }
};

const confirm = () => {
    emit('save', {
        monthly_amount: Number(amount.value),
        shopping_day: shoppingDay.value,
        category_ids: selectedIds.value
    });
};
</script>
