<template>
    <section>
        <div v-if="loading && !plan" role="status" aria-label="Cargando el plan de compras" class="space-y-3 animate-pulse">
            <div class="h-16 rounded-2xl bg-surface-hover"></div>
            <div class="h-24 rounded-2xl bg-surface-hover"></div>
            <div class="h-12 rounded-xl bg-surface-hover"></div>
            <div class="h-12 rounded-xl bg-surface-hover"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-danger">{{ error }}</p>
            <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
        </div>

        <div v-else-if="isEmpty" class="card p-6 text-center">
            <p class="text-base font-bold text-ink">
                Aún no declaraste lo que consumes por semana
            </p>
            <p class="mt-1 text-sm text-ink-muted">
                Con tus hábitos armamos la lista de lo que te falta comprar.
            </p>
            <router-link :to="{ name: 'shopping-habits' }" class="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-action-solid px-6 text-sm font-bold text-white shadow-lg shadow-action/20">
                Declarar hábitos
            </router-link>
        </div>

        <div v-else-if="plan" class="space-y-4">
            <p class="text-sm text-ink-muted">{{ weekLabel }}</p>

            <BudgetStrip :ceiling-state="plan.ceiling_state" :ceiling="plan.ceiling" :estimate="plan.estimate"
                :category-name="plan.ceiling?.category_name ?? budget?.category_name ?? null" @choose="openSheet" />

            <EstimateSummary :estimate="plan.estimate" />

            <ul v-if="plan.lines.length > 0" class="divide-y divide-line-soft">
                <PlanLineRow v-for="line in plan.lines" :key="line.product_id" :line="line" />
            </ul>
            <p v-else class="card p-4 text-sm text-ink-soft">
                Tu despensa cubre todo lo de esta semana
            </p>

            <CoveredSection :items="plan.covered" />
        </div>

        <FoodBudgetSheet v-if="sheetOpen" :budget="budget" :categories="categories" :loading="categoriesLoading"
            :error="categoriesError" :saving="saving" @close="sheetOpen = false" @retry="loadCategories"
            @save="onSave" />
    </section>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import { useWeeklyPlan } from "@/composables/useWeeklyPlan";
import { useFoodBudget } from "@/composables/useFoodBudget";
import { formatDayMonth } from "@/utils/shoppingFormat";
import type { IFoodBudgetPayload } from "@/interfaces/IShopping";
import FoodBudgetSheet from "@/views/shopping/components/FoodBudgetSheet.vue";
import BudgetStrip from "@/views/shopping/components/BudgetStrip.vue";
import CoveredSection from "@/views/shopping/components/CoveredSection.vue";
import EstimateSummary from "@/views/shopping/components/EstimateSummary.vue";
import PlanLineRow from "@/views/shopping/components/PlanLineRow.vue";
import Button from "@/components/Button.vue";

const { plan, loading, error, isEmpty, load } = useWeeklyPlan();

const { budget, categories, categoriesLoading, categoriesError, saving, loadCategories, save } =
    useFoodBudget(load);

const sheetOpen = ref(false);

const openSheet = () => {
    sheetOpen.value = true;
    loadCategories();
};

/** The sheet closes only when the save worked: on a failure the user keeps their choice. */
const onSave = async (payload: IFoodBudgetPayload) => {
    if (await save(payload)) {
        sheetOpen.value = false;
    }
};

const weekLabel = computed(() =>
    plan.value
        ? `Semana del ${formatDayMonth(plan.value.week.starts_on)} al ${formatDayMonth(plan.value.week.ends_on)}`
        : ''
);
</script>
