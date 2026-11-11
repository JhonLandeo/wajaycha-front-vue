<template>
    <section>
        <div v-if="loading && !plan" role="status" aria-label="Cargando el plan de compras" class="space-y-3 animate-pulse">
            <div class="h-16 rounded-2xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-24 rounded-2xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-12 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-12 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
            <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
        </div>

        <div v-else-if="isEmpty" class="card p-6 text-center">
            <p class="text-base font-bold text-gray-900 dark:text-neutral-100">
                Aún no declaraste lo que consumes por semana
            </p>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Con tus hábitos armamos la lista de lo que te falta comprar.
            </p>
            <router-link :to="{ name: 'shopping-habits' }" class="btn-primary mt-4 inline-flex min-h-[44px] items-center">
                Declarar hábitos
            </router-link>
        </div>

        <div v-else-if="plan" class="space-y-4">
            <p class="text-sm text-gray-500 dark:text-neutral-400">{{ weekLabel }}</p>

            <BudgetStrip :ceiling-state="plan.ceiling_state" :ceiling="plan.ceiling" :estimate="plan.estimate"
                :category-name="plan.ceiling?.category_name ?? budget?.category_name ?? null" @choose="openSheet" />

            <EstimateSummary :estimate="plan.estimate" />

            <ul v-if="plan.lines.length > 0" class="divide-y divide-gray-100 dark:divide-neutral-700">
                <PlanLineRow v-for="line in plan.lines" :key="line.product_id" :line="line" />
            </ul>
            <p v-else class="card p-4 text-sm text-gray-600 dark:text-neutral-300">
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
