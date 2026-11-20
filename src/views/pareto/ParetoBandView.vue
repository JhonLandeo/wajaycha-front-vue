<!--
    Una banda de Pareto, a fondo.

    Pantalla propia y no un modal, por la misma razon que las reglas de una
    categoria: adentro hay listas largas que se recorren, y eso no entra en un
    dialogo de 360 px. Ademas es contenido que el usuario explora — merece una
    URL a la que volver, con el periodo que estaba mirando en la query.

    La pantalla de arriba contesta "¿voy bien?". Esta contesta la siguiente:
    "¿donde se me fue?". Por eso las categorias vienen ordenadas por gasto real
    y con el corte del 80% marcado, y no alfabeticamente como en la tarjeta de
    escritorio: una lista de 59 nombres en orden alfabetico no es un reporte de
    Pareto, es una guia telefonica.
-->
<template>
    <div class="min-h-full bg-surface-raised/50 p-4 md:p-6">
        <div class="mx-auto flex max-w-3xl flex-col gap-4">
            <Card size="lg" padding="md" class="flex flex-col gap-3">
                <router-link :to="backTo"
                    class="inline-flex w-fit items-center gap-2 py-2.5 text-sm font-medium text-ink-soft hover:text-action-strong">
                    <v-icon name="hi-chevron-left" scale="0.9" aria-hidden="true" />
                    Volver a Pareto
                </router-link>

                <div>
                    <h1 class="text-2xl font-extrabold tracking-tight text-ink">
                        {{ band?.name ?? 'Banda' }}
                    </h1>
                    <p class="mt-1 text-sm text-ink-muted">{{ periodLabel }}</p>
                </div>
            </Card>

            <div v-if="loading" class="flex flex-col items-center gap-3 p-10">
                <div class="h-8 w-8 animate-spin rounded-full border-4 border-action-solid border-t-transparent"></div>
                <span class="font-medium text-ink-faint">Cargando la banda…</span>
            </div>

            <Card v-else-if="!band" size="lg" padding="none" class="p-10">
                <EmptyState
                    icon="hi-solid-search"
                    title="Esta banda no existe en el periodo que estás mirando." />
            </Card>

            <template v-else>
                <!-- ¿Voy bien? La misma pregunta de la lista, con espacio para contestarla entera. -->
                <Card as="section" padding="none" class="p-5" aria-labelledby="band-progress-heading">
                    <h2 id="band-progress-heading" class="sr-only">Consumo de la banda</h2>

                    <div class="flex items-baseline justify-between gap-3">
                        <p class="text-3xl font-extrabold tabular-nums text-ink">
                            {{ formatCurrency(band.spent) }}
                        </p>
                        <p class="text-sm font-medium text-ink-muted">
                            de {{ formatCurrency(band.monthly_budget) }}
                        </p>
                    </div>

                    <div class="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-hover shadow-inner"
                        role="progressbar" :aria-valuenow="Math.round(health.barWidth)" aria-valuemin="0"
                        aria-valuemax="100" :aria-label="`Consumo de ${band.name}`">
                        <div class="h-full transition-all duration-700 ease-out" :class="barTone"
                            :style="{ width: `${health.barWidth}%` }"></div>
                    </div>

                    <p class="mt-2 text-sm font-semibold"
                        :class="health.status === 'over' ? 'text-danger' : 'text-ink-soft'">
                        {{ marginLabel }}
                    </p>

                    <!--
                        Meta contra configurado baja hasta acá a proposito. Es una
                        pregunta sobre COMO se armo el plan, no sobre como va el mes,
                        y arriba competia con la unica cifra que el usuario vino a ver.
                    -->
                    <div class="mt-4 flex flex-wrap gap-2 border-t border-line-soft pt-4">
                        <Badge variant="info">
                            Meta: {{ band.percentage }}%
                        </Badge>
                        <span class="rounded-md border px-2 py-0.5 text-xs font-semibold" :class="configuredTone">
                            Configurado: {{ band.actual_percentage }}%
                        </span>
                    </div>
                </Card>

                <!-- ¿Dónde se me fue? -->
                <Card as="section" padding="none" class="overflow-hidden" aria-labelledby="band-spend-heading">
                    <div class="px-4 pb-2 pt-4">
                        <h2 id="band-spend-heading"
                            class="text-sm font-bold uppercase tracking-wider text-ink-muted">
                            Dónde se te fue
                        </h2>
                        <p v-if="vital.length" class="mt-1 text-xs text-ink-muted">
                            {{ vitalSummary }}
                        </p>
                    </div>

                    <ul v-if="vital.length" class="divide-y divide-line-soft">
                        <li v-for="row in vital" :key="row.category.id">
                            <ParetoCategoryRow :ranked="row" @select="openSheet(row.category)" />
                        </li>
                    </ul>

                    <p v-else class="px-4 pb-4 text-sm text-ink-muted">
                        Todavía no hay gasto registrado en esta banda para el periodo.
                    </p>

                    <template v-if="rest.length">
                        <button type="button"
                            class="flex min-h-12 w-full items-center justify-between gap-2 border-t border-line-soft px-4 text-sm font-medium text-ink-soft"
                            :aria-expanded="restExpanded" @click="restExpanded = !restExpanded">
                            <span>{{ restLabel }}</span>
                            <v-icon :name="restExpanded ? 'hi-chevron-down' : 'hi-chevron-right'" scale="0.9"
                                aria-hidden="true" />
                        </button>
                        <ul v-show="restExpanded" class="divide-y divide-line-soft">
                            <li v-for="row in rest" :key="row.category.id">
                                <ParetoCategoryRow :ranked="row" @select="openSheet(row.category)" />
                            </li>
                        </ul>
                    </template>
                </Card>

                <!--
                    Los sobres anuales van aparte y sin barra agregada: un sobre se
                    consume a saltos, y promediarlo contra un mes produce una
                    advertencia sobre un presupuesto que nadie paso. Cada uno lleva
                    su propio consumo del año.
                -->
                <Card v-if="envelopes.length" as="section" padding="none" class="overflow-hidden"
                    aria-labelledby="band-envelopes-heading">
                    <div class="px-4 pb-2 pt-4">
                        <h2 id="band-envelopes-heading"
                            class="text-sm font-bold uppercase tracking-wider text-warning">
                            Sobres anuales
                        </h2>
                        <p class="mt-1 text-xs text-ink-muted">
                            Se miden contra el año entero, no contra este mes.
                        </p>
                    </div>
                    <ul class="divide-y divide-line-soft">
                        <li v-for="envelope in envelopes" :key="envelope.id">
                            <ParetoEnvelopeRow :category="envelope" @select="openSheet(envelope)" />
                        </li>
                    </ul>
                </Card>
            </template>
        </div>

        <ParetoCategorySheet v-if="selected" :category="selected" :bands="bandOptions" :current-band-id="bandId"
            :loading="saving" @close="selected = null" @save="saveCategory" @move="moveCategory"
            @view-transactions="viewCategoryTransactions" />

        <CategoryTransactionsDrawer :show="showTransactions" :category="transactionsCategory" :year="filterYear"
            :month="filterMonth" :transactions-route="transactionsRoute" @close="showTransactions = false" />
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, type RouteLocationRaw } from 'vue-router';
import { useToast } from 'vue-toastification';
import ParetoCategoryRow from '@/views/pareto/components/ParetoCategoryRow.vue';
import ParetoEnvelopeRow from '@/views/pareto/components/ParetoEnvelopeRow.vue';
import ParetoCategorySheet from '@/views/pareto/components/ParetoCategorySheet.vue';
import CategoryTransactionsDrawer from '@/views/pareto/components/CategoryTransactionsDrawer.vue';
import Badge from '@/components/Badge.vue';
import Card from '@/components/Card.vue';
import EmptyState from '@/components/EmptyState.vue';
import ParetoClassificationRepository from '@/repositories/ParetoClassificationRepository';
import CategoryRepository from '@/repositories/CategoryRepository';
import type { IPareto, IParetoCategory } from '@/interfaces/IPareto';
import { formatCurrency } from '@/utils/formatters';
import { describeBand, rankBySpend } from '@/utils/paretoBand';

const MONTHS = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

const route = useRoute();
const toast = useToast();

const bands = ref<IPareto[]>([]);
const loading = ref(false);
const saving = ref(false);
const selected = ref<IParetoCategory | null>(null);
const restExpanded = ref(false);

const bandId = computed(() => Number(route.params.id));

/** `null` y no `undefined`: es lo que el backend interpreta como "todo el rango". */
const asFilter = (value: unknown): number | null => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const filterMonth = computed(() => asFilter(route.query.month));
const filterYear = computed(() => asFilter(route.query.year));

/** Volver al periodo que el usuario estaba mirando, no al mes actual. */
const backTo = computed(() => ({ name: 'pareto', query: route.query }));

const periodLabel = computed(() => {
    const month = filterMonth.value;
    const year = filterYear.value;
    if (month && year) return `${MONTHS[month - 1]} de ${year}`;
    if (year) return `Año ${year}`;
    return 'Todo el histórico';
});

const band = computed(() => bands.value.find((row) => row.id === bandId.value) ?? null);

const bandOptions = computed(() => bands.value.map((row) => ({ id: row.id, name: row.name })));

const isEnvelope = (category: IParetoCategory) => category.budget_period === 'yearly';

const envelopes = computed(() => (band.value?.categories ?? []).filter(isEnvelope));

const ranked = computed(() => rankBySpend((band.value?.categories ?? []).filter((c) => !isEnvelope(c))));

const vital = computed(() => ranked.value.filter((row) => row.isVital));
const rest = computed(() => ranked.value.filter((row) => !row.isVital));

const vitalSummary = computed(() => {
    const count = vital.value.length;
    const covered = vital.value.length ? vital.value[vital.value.length - 1].cumulative : 0;
    const noun = count === 1 ? 'categoría explica' : `${count} categorías explican`;
    return `${count === 1 ? 'Una' : ''} ${noun} el ${covered}% de lo que gastaste`.trim();
});

const restLabel = computed(() => {
    const count = rest.value.length;
    return `${restExpanded.value ? 'Ocultar' : 'Ver'} las otras ${count} ${count === 1 ? 'categoría' : 'categorías'}`;
});

const health = computed(() =>
    describeBand(band.value?.spent ?? 0, band.value?.monthly_budget ?? 0, band.value?.percentage_spent ?? 0)
);

const BAR_TONES = {
    'on-track': 'bg-success',
    warning: 'bg-warning',
    over: 'bg-danger',
    unbudgeted: 'bg-line-strong'
} as const;

const barTone = computed(() => BAR_TONES[health.value.status]);

const marginLabel = computed(() => {
    if (health.value.status === 'unbudgeted') return 'Esta banda no tiene presupuesto asignado';
    if (health.value.status === 'over') return `Te pasaste por ${formatCurrency(health.value.difference)}`;
    return `Te quedan ${formatCurrency(health.value.difference)}`;
});

/** La misma tolerancia que la tarjeta de escritorio: ±2 puntos es dar en la meta. */
const configuredTone = computed(() => {
    const diff = Math.abs((band.value?.actual_percentage ?? 0) - (band.value?.percentage ?? 0));
    if (diff <= 2) return 'bg-success/10 text-success border-success/30';
    if (diff <= 5) return 'bg-warning/10 text-warning border-warning/30';
    return 'bg-danger/10 text-danger border-danger/30';
});

/**
 * Se pide el reporte entero y se elige la banda acá. Es el mismo endpoint que
 * ya alimenta la lista —con `spent` y `budget_in_window` por categoria ya
 * resueltos— y ademas deja a mano las otras bandas, que son justamente las
 * opciones a las que se puede mover una categoria.
 */
const load = async () => {
    if (loading.value) return;
    loading.value = true;
    try {
        const params = { per_page: 100, page: 1, month: filterMonth.value, year: filterYear.value };
        const response = await ParetoClassificationRepository.index(params);
        bands.value = response?.data?.data ?? [];
    } catch (error) {
        console.error('Error fetching the Pareto band:', error);
        toast.error('Error al cargar la banda');
    } finally {
        loading.value = false;
    }
};

const openSheet = (category: IParetoCategory) => {
    selected.value = category;
};

const transactionsCategory = ref<IParetoCategory | null>(null);
const showTransactions = ref(false);

/** Abre el detalle de movimientos sin salir de la banda. */
const viewCategoryTransactions = () => {
    const category = selected.value;
    if (!category) return;

    transactionsCategory.value = category;
    selected.value = null;
    showTransactions.value = true;
};

const transactionsRoute = computed<RouteLocationRaw>(() => {
    const category = transactionsCategory.value;
    const isEnvelope = category?.budget_period === 'yearly';

    return {
        name: 'transaction',
        query: {
            ...(category ? { category: String(category.id) } : {}),
            ...(isEnvelope ? { month: 'all' } : (filterMonth.value ? { month: String(filterMonth.value) } : {})),
            ...(filterYear.value ? { year: String(filterYear.value) } : {})
        }
    };
});

const saveCategory = async ({ name, budget }: { name: string; budget: number }) => {
    const category = selected.value;
    if (!category || saving.value) return;

    saving.value = true;
    try {
        // `budget_period` se omite a proposito: la API lo valida con `sometimes`
        // y deja el guardado como esta. Mandarlo desde aca obligaria a esta
        // pantalla a decidir un periodo que nunca pregunto.
        await CategoryRepository.update(category.id, {
            name,
            monthly_budget: budget,
            type: category.type,
            pareto_classification_id: bandId.value
        });
        toast.success('Categoría actualizada');
        selected.value = null;
        await load();
    } catch (error) {
        console.error('Error updating the category:', error);
        toast.error('Error al actualizar la categoría');
    } finally {
        saving.value = false;
    }
};

const moveCategory = async (paretoId: number) => {
    const category = selected.value;
    if (!category || saving.value) return;

    saving.value = true;
    try {
        await CategoryRepository.patchPareto(category.id, paretoId);
        toast.success('Categoría reasignada correctamente');
        selected.value = null;
        await load();
    } catch (error) {
        console.error('Error reassigning the category:', error);
        toast.error('Error al reasignar la categoría');
    } finally {
        saving.value = false;
    }
};

watch([filterMonth, filterYear, bandId], () => {
    restExpanded.value = false;
    load();
});

onMounted(load);
</script>
