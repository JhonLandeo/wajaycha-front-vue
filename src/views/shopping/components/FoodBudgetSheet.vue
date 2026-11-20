<template>
    <BaseBottomSheet title="Presupuesto de comida"
        description="Monto mensual y categorías que cuentan como comida para casa." @close="emit('close')">
        <p v-if="loading" role="status" class="py-4 text-sm text-ink-muted">
            Cargando categorías…
        </p>

        <div v-else-if="error" class="py-4">
            <p role="alert" class="text-sm text-danger">{{ error }}</p>
            <Button variant="outline" type="button" class="mt-3 min-h-11" @click="emit('retry')">Reintentar</Button>
        </div>

        <p v-else-if="topLevel.length === 0" class="py-4 text-sm text-ink-muted">
            No tienes categorías de gasto todavía.
        </p>

        <div v-else class="space-y-5 pb-2">
            <div>
                <Field label="Presupuesto mensual" :input-id="amountId">
                    <template #default="{ id, describedBy }">
                        <input :id="id" :aria-describedby="describedBy" v-model.number="amount" type="number"
                            inputmode="decimal" min="0" step="0.01"
                            class="form-input min-h-12 w-full rounded-xl text-lg font-bold tabular-nums" />
                    </template>
                </Field>
                <div class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                    <span>Sugerido según tus categorías: <strong class="tabular-nums">{{ formatMoney(suggested) }}</strong></span>
                    <button v-if="suggested > 0" type="button" class="font-bold text-action-strong hover:underline"
                        @click="amount = suggested">
                        Usar sugerido
                    </button>
                </div>
            </div>

            <div>
                <p class="text-sm font-bold text-ink">Categorías que cuentan</p>
                <p class="mt-0.5 text-xs text-ink-muted">
                    Si eliges una categoría padre, sus subcategorías entran automáticamente.
                </p>

                <ul class="mt-3 space-y-2">
                    <li v-for="category in topLevel" :key="category.id">
                        <label
                            class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm transition-colors"
                            :class="selectedIds.includes(category.id)
                                ? 'border-action bg-action/10 text-action-strong '
                                : 'border-line text-ink-soft border-line text-ink-soft'">
                            <input type="checkbox" :checked="selectedIds.includes(category.id)" :disabled="saving"
                                class="h-4 w-4 shrink-0 accent-action"
                                @change="toggleCategory(category)" />
                            <span class="min-w-0 flex-1">
                                <span class="block truncate font-semibold">{{ category.name }}</span>
                                <span v-if="childrenCount(category.id) > 0" class="block text-2xs text-ink-faint">
                                    Incluye {{ childrenCount(category.id) }} {{ childrenCount(category.id) === 1 ? 'subcategoría' : 'subcategorías' }}
                                </span>
                            </span>
                        </label>
                    </li>
                </ul>
            </div>

            <Field label="Día de compra">
                <template #default="{ id, invalid }">
                    <BaseSelect v-model="shoppingDay" :options="SHOPPING_DAYS" :input-id="id" class="w-full"
                        :invalid="invalid" aria-label="Día de compra" />
                </template>
            </Field>

            <p class="rounded-xl bg-surface-raised p-3 text-xs leading-relaxed text-ink-muted bg-surface-raised text-ink-muted">
                Solo incluye comida para casa: mercado, verdulería, carnicería y alimentos del supermercado.
                No incluye restaurantes, delivery, limpieza ni cuidado personal.
            </p>
        </div>

        <template #actions>
            <Button type="button" class="min-h-11 w-full rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50" :disabled="saving || topLevel.length === 0 || selectedIds.length === 0 || amount === '' || Number(amount) < 0" @click="confirm">
                {{ saving ? 'Guardando…' : 'Guardar presupuesto' }}
            </Button>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref, useId, watch } from "vue";
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import Field from "@/components/Field.vue";
import type { ICategory } from "@/interfaces/ICategory";
import type { IFoodBudget, IFoodBudgetPayload } from "@/interfaces/IShopping";
import { formatMoney } from "@/utils/shoppingFormat";
import Button from "@/components/Button.vue";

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
