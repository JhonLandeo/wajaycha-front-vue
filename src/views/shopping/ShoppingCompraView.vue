<template>
    <section>
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
                <h2 class="text-lg font-bold text-ink">Compra</h2>
                <p class="text-sm text-ink-muted">{{ weekLabel }}</p>
            </div>
            <Button variant="outline" size="sm" @click="shareShopping">Compartir</Button>
        </div>

        <div class="mb-3 flex flex-wrap items-center gap-2">
            <Button size="sm" :variant="source === 'all' ? 'soft' : 'ghost'" :pressed="source === 'all'"
                @click="setSource('all')">
                Todo
            </Button>
            <Button size="sm" :variant="source === 'menu' ? 'soft' : 'ghost'" :pressed="source === 'menu'"
                @click="setSource('menu')">
                Menú
            </Button>
            <Button size="sm" :variant="source === 'habits' ? 'soft' : 'ghost'" :pressed="source === 'habits'"
                @click="setSource('habits')">
                Hábitos
            </Button>
        </div>

        <div class="mb-3 flex flex-wrap items-center gap-2">
            <IconButton label="Semana anterior" icon="hi-chevron-left" @click="changeWeek(-1)" />
            <Button variant="ghost" size="sm" @click="goCurrentWeek">Hoy</Button>
            <IconButton label="Semana siguiente" icon="hi-chevron-right" @click="changeWeek(1)" />
            <span class="text-sm text-ink-muted">{{ weekLabel }}</span>
        </div>

        <div v-if="loading && !plan" role="status" class="card p-6 text-sm text-ink-muted">
            Calculando la compra…
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-danger">{{ error }}</p>
            <Button variant="outline" class="mt-3" @click="load">Reintentar</Button>
        </div>

        <div v-else-if="plan" class="space-y-4">
            <section class="card p-4" aria-label="Resumen de la compra">
                <div class="grid gap-4 md:grid-cols-3 md:divide-x md:divide-line-soft">
                    <div class="min-w-0 md:pr-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <p class="text-sm font-bold text-ink">Llevas {{ checkedCount }} de {{ totalCount }} productos</p>
                            <p v-if="checkedCount === 0" class="text-sm italic text-ink-muted">Nada marcado todavía</p>
                            <p v-else-if="checkedPricedCount === 0" class="text-sm italic text-ink-muted">Sin precio marcado</p>
                            <p v-else class="text-lg font-black tabular-nums text-ink">{{ formatMoney(checkedTotal) }}</p>
                        </div>
                        <p v-if="checkedCount > 0 && checkedPricedCount > 0 && estimateTotal !== null"
                            class="mt-0.5 text-xs text-ink-muted">
                            de {{ formatMoney(estimateTotal) }} estimados
                        </p>
                        <div class="mt-2 h-2 overflow-hidden rounded-full bg-surface-hover" role="progressbar"
                            aria-label="Productos marcados" aria-valuemin="0" aria-valuemax="100"
                            :aria-valuenow="checkedPercent">
                            <div class="h-full rounded-full bg-action" :style="{ width: `${checkedPercent}%` }"></div>
                        </div>
                    </div>

                    <div class="min-w-0 md:px-4">
                        <BudgetStrip bare :ceiling-state="plan.ceiling_state" :ceiling="plan.ceiling"
                            :estimate="plan.estimate"
                            :category-name="plan.ceiling?.category_name ?? budget?.category_name ?? null"
                            @choose="openSheet" />
                    </div>

                    <div class="min-w-0 md:pl-4">
                        <EstimateSummary bare :estimate="plan.estimate" />
                    </div>
                </div>
            </section>

            <template v-if="plan.lines.length > 0">
                <div class="columns-1 gap-x-8 lg:columns-2">
                    <section v-for="group in groupedLines" :key="group.aisle"
                        class="mb-4 min-w-0 break-inside-avoid space-y-1 rounded-2xl border border-line-soft bg-surface p-3">
                        <div class="flex items-baseline justify-between gap-2">
                            <h3 class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ group.aisle }}</h3>
                            <span class="text-2xs text-ink-faint">{{ group.lines.length }}</span>
                        </div>
                        <ul class="divide-y divide-line-soft">
                            <PlanLineRow v-for="line in group.lines" :key="line.product_id" :line="line"
                                @toggle="toggleLine" />
                        </ul>
                    </section>
                </div>
            </template>

            <div v-else-if="plan.covered.length > 0" class="card p-4 text-sm text-ink-soft">
                Tu despensa cubre todo lo de esta semana.
            </div>

            <div v-else-if="source === 'habits'" class="card p-6 text-center">
                <p class="text-base font-bold text-ink">Aún no declaraste lo que consumes por semana</p>
                <p class="mt-1 text-sm text-ink-muted">Con tus hábitos armamos la lista de lo que te falta comprar.</p>
                <router-link :to="{ name: 'shopping-habits' }"
                    class="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-action-solid px-6 text-sm font-bold text-white shadow-lg shadow-action/20">
                    Declarar hábitos
                </router-link>
            </div>

            <div v-else-if="source === 'menu'" class="card p-6 text-center">
                <p class="text-base font-bold text-ink">No hay comidas planificadas para esta semana</p>
                <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
                    class="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-action-solid px-6 text-sm font-bold text-white shadow-lg shadow-action/20">
                    Ir al menú
                </router-link>
            </div>

            <div v-else class="card p-6 text-center">
                <p class="text-base font-bold text-ink">No hay compras pendientes</p>
                <p class="mt-1 text-sm text-ink-muted">Planifica la semana o declara tus hábitos para armar la lista.</p>
            </div>

            <CoveredSection :items="plan.covered" />
        </div>

        <FoodBudgetSheet v-if="sheetOpen" :budget="budget" :categories="categories" :loading="categoriesLoading"
            :error="categoriesError" :saving="saving" @close="sheetOpen = false" @retry="loadCategories"
            @save="onSave" />
    </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from "vue";
import type { LocationQuery } from "vue-router";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { useFoodBudget } from "@/composables/useFoodBudget";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import { formatDayMonth, formatMoney, formatQuantity, todayInLima } from "@/utils/shoppingFormat";
import { AISLE_ORDER, aisleFor, type Aisle } from "@/utils/aisles";
import { shareOnWhatsApp } from "@/utils/whatsappShare";
import type { IFoodBudgetPayload, IPlanLine, IWeeklyPlan } from "@/interfaces/IShopping";
import Button from "@/components/Button.vue";
import IconButton from "@/components/IconButton.vue";
import BudgetStrip from "@/views/shopping/components/BudgetStrip.vue";
import CoveredSection from "@/views/shopping/components/CoveredSection.vue";
import EstimateSummary from "@/views/shopping/components/EstimateSummary.vue";
import FoodBudgetSheet from "@/views/shopping/components/FoodBudgetSheet.vue";
import PlanLineRow from "@/views/shopping/components/PlanLineRow.vue";

type Source = "all" | "menu" | "habits";

const route = useRoute();
const router = useRouter();
const toast = useToast();

const plan = ref<IWeeklyPlan | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const updatingId = ref<number | null>(null);
const sheetOpen = ref(false);

const weekStart = ref(weekFromQuery(route.query.week_start) ?? mondayOf(todayInLima()));
const source = ref<Source>(sourceFromQuery(route.query.sources));

const weekLabel = computed(() =>
    plan.value
        ? `Semana del ${formatDayMonth(plan.value.week.starts_on)} al ${formatDayMonth(plan.value.week.ends_on)}`
        : "Semana actual"
);

const groupedLines = computed(() => {
    const groups = new Map<Aisle, IPlanLine[]>();

    for (const line of plan.value?.lines ?? []) {
        const aisle = aisleFor(line.product_name);
        groups.set(aisle, [...(groups.get(aisle) ?? []), line]);
    }

    return AISLE_ORDER.flatMap((aisle) => {
        const lines = groups.get(aisle);

        return lines ? [{ aisle, lines }] : [];
    });
});

const checkedCount = computed(() => (plan.value?.lines ?? []).filter((line) => line.checked).length);
const checkedPricedCount = computed(() =>
    (plan.value?.lines ?? []).filter((line) => line.checked && line.price?.estimated_cost != null).length
);
const totalCount = computed(() => plan.value?.lines.length ?? 0);
const checkedTotal = computed(() =>
    (plan.value?.lines ?? []).reduce(
        (sum, line) => sum + (line.checked ? (line.price?.estimated_cost ?? 0) : 0),
        0
    )
);
const estimateTotal = computed(() => plan.value?.estimate?.total ?? null);
const checkedPercent = computed(() =>
    totalCount.value === 0 ? 0 : Math.round((checkedCount.value / totalCount.value) * 100)
);

const load = async () => {
    loading.value = true;
    error.value = null;

    try {
        const sources = source.value === "all" ? "menu,habits" : source.value;
        const { data } = await ShoppingRepository.shoppingList(weekStart.value, sources);
        plan.value = data.data;
    } catch {
        plan.value = null;
        error.value = "No pudimos calcular la compra.";
    } finally {
        loading.value = false;
    }
};

const { budget, categories, categoriesLoading, categoriesError, saving, loadCategories, save } =
    useFoodBudget(load);

const setSource = (next: Source) => {
    if (source.value === next) return;

    source.value = next;
    replaceQuery();
    void load();
};

const changeWeek = (delta: number) => {
    weekStart.value = addDays(weekStart.value, delta * 7);
    replaceQuery();
    void load();
};

const goCurrentWeek = () => {
    weekStart.value = mondayOf(todayInLima());
    replaceQuery();
    void load();
};

const toggleLine = async (line: IPlanLine) => {
    if (updatingId.value !== null) return;

    const next = !(line.checked ?? false);
    line.checked = next;
    updatingId.value = line.product_id;

    try {
        await ShoppingRepository.setShoppingListCheck(weekStart.value, line.product_id, next);
    } catch {
        line.checked = !next;
        toast.error("No pudimos guardar la marca");
    } finally {
        updatingId.value = null;
    }
};

const openSheet = () => {
    sheetOpen.value = true;
    void loadCategories();
};

const onSave = async (payload: IFoodBudgetPayload) => {
    if (await save(payload)) {
        sheetOpen.value = false;
    }
};

const shareShopping = () => {
    if (!plan.value) return;

    const lines = [`Compra · ${weekLabel.value}`];

    for (const line of plan.value.lines) {
        const cost = line.price?.estimated_cost;
        const mark = line.checked ? "[x] " : "[ ] ";
        lines.push(
            `${mark}${line.product_name}: ${formatQuantity(line.to_buy_quantity, line.unit)}${cost != null ? ` · ${formatMoney(cost)}` : ""}`
        );
    }

    if (plan.value.lines.length === 0) {
        lines.push("No hay compras pendientes.");
    }

    if (plan.value.estimate?.total != null) {
        lines.push("", `Total estimado: ${formatMoney(plan.value.estimate.total)}`);
    }

    lines.push("", sourceLabel());
    shareOnWhatsApp(lines.join("\n"));
};

const sourceLabel = (): string => {
    if (source.value === "menu") return "Fuente: menú semanal de Wajaycha.";
    if (source.value === "habits") return "Fuente: hábitos de Wajaycha.";
    return "Fuente: menú y hábitos de Wajaycha.";
};

const replaceQuery = () => {
    const query: LocationQuery = { ...route.query, week_start: weekStart.value };

    if (source.value === "all") {
        delete query.sources;
    } else {
        query.sources = source.value;
    }

    void router.replace({ query });
};

function sourceFromQuery(value: unknown): Source {
    return value === "menu" || value === "habits" ? value : "all";
}

function weekFromQuery(value: unknown): string | null {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? mondayOf(value)
        : null;
}

function parseIso(value: string): Date {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day);
}

function isoDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function mondayOf(value: string): string {
    const date = parseIso(value);
    const offset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - offset);
    return isoDate(date);
}

function addDays(value: string, days: number): string {
    const date = parseIso(value);
    date.setDate(date.getDate() + days);
    return isoDate(date);
}

onMounted(load);
</script>
