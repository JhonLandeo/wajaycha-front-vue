<template>
    <div
        class="card hover:shadow-md transition-shadow duration-300 p-6 group flex flex-col h-full min-w-0">
        <div class="flex items-center justify-between gap-3 mb-4">
            <div class="flex min-w-0 flex-wrap items-center gap-2">
                <h3
                    class="text-lg font-bold text-gray-900 dark:text-neutral-100 group-hover:text-primary transition-colors">
                    {{ name }}
                </h3>
                <span
                    class="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-100 dark:border-blue-800"
                    title="Tu meta establecida">
                    Meta: {{ percentage }}%
                </span>
                <span class="text-xs font-semibold px-2 py-0.5 rounded-md border" :class="percentageDiffClass"
                    :title="`Porcentaje real basado en tus categorías, con los sobres anuales contados a un doceavo: ${actualPercentage}%`">
                    Configurado: {{ actualPercentage }}%
                </span>
            </div>
            <div class="flex shrink-0 gap-2">
                <button
                    class="px-3 py-1.5 bg-gray-50 dark:bg-neutral-700/50 hover:bg-primary hover:text-white dark:hover:bg-primary rounded-lg transition-all duration-300 text-gray-500 flex items-center gap-1.5 text-sm font-medium border border-gray-100 dark:border-neutral-600 hover:border-primary shadow-sm"
                    title="Editar" @click.stop="$emit('edit')">
                    <v-icon fill="orange" name="fa-edit" />
                </button>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-4 mb-6">
            <div>
                <p class="text-xs text-gray-500 dark:text-neutral-400 uppercase tracking-wider mb-1 font-semibold"
                    title="Solo las categorías de ritmo mensual. Los sobres anuales se listan aparte.">
                    Presupuesto mensual</p>
                <p class="text-lg font-bold text-gray-900 dark:text-neutral-100">{{ formatCurrency(budget) }}</p>
            </div>
            <div>
                <p class="text-xs text-gray-500 dark:text-neutral-400 uppercase tracking-wider mb-1 font-semibold">Gastado
                </p>
                <p class="text-lg font-bold" :class="spent > budget ? 'text-red-600' : 'text-green-600'">
                    {{ formatCurrency(spent) }}
                </p>
            </div>
        </div>

        <div class="mb-5">
            <div class="flex justify-between items-end gap-3 mb-2">
                <span class="text-sm font-medium text-gray-500 dark:text-neutral-400">Progreso</span>
                <span class="text-sm font-bold"
                    :class="spent > budget ? 'text-red-500' : 'text-gray-900 dark:text-neutral-100'">
                    {{ percentageSpent }}%
                    <span class="font-medium text-gray-500 dark:text-neutral-400">
                        ({{ formatCurrency(spent) }})
                    </span>
                </span>
            </div>
            <div class="w-full bg-gray-200 dark:bg-neutral-700/80 rounded-full h-2.5 overflow-hidden shadow-inner">
                <div class="h-full transition-all duration-700 ease-out" :class="progressColor"
                    :style="{ width: `${Math.min(percentageSpent, 100)}%` }"></div>
            </div>
        </div>

        <div class="flex-1 flex flex-col">
            <div class="mb-3 flex flex-wrap items-stretch gap-2">
                <button
                    class="flex min-w-0 flex-1 items-center gap-2 text-sm text-primary hover:text-primary-hover font-medium py-2 px-3 bg-primary/5 hover:bg-primary/10 rounded-lg transition-all duration-300 border border-transparent hover:border-primary/20"
                    @click="expanded = !expanded">
                    <v-icon :name="expanded ? 'hi-chevron-down' : 'hi-chevron-right'" scale="0.95" />
                    <span>{{ budgetedRhythmCount }} categorías mensuales</span>
                </button>
                <button v-if="unbudgetedRhythmCount > 0" type="button"
                    class="flex shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold text-primaryDeep bg-primary/5 hover:bg-primary/10 border border-transparent hover:border-primary/20 transition-all"
                    :aria-pressed="showUnbudgetedRhythm"
                    :title="showUnbudgetedRhythm ? 'Ocultar categorías sin presupuesto' : 'Mostrar categorías sin presupuesto; su gasto ya está incluido en el total de la banda'"
                    @click="toggleUnbudgetedRhythm">
                    <v-icon :name="showUnbudgetedRhythm ? 'hi-x' : 'hi-plus'" scale="0.8" />
                    {{ showUnbudgetedRhythm ? 'Ocultar' : addLabel(unbudgetedRhythmCount, unbudgetedRhythmSpent) }}
                </button>
            </div>

            <div v-show="expanded" class="flex flex-col min-h-[100px]">
                <draggable v-model="shownRhythmCategories" group="categories" item-key="id"
                    class="flex-1 space-y-2" ghost-class="opacity-50"
                    drag-class="rotate-2" @change="onDragChange">
                    <template #item="{ element }">
                        <div
                            class="flex min-w-0 items-center justify-between p-3 bg-gray-50 dark:bg-neutral-700/30 rounded-lg border border-gray-100 dark:border-neutral-600 cursor-move hover:bg-white dark:hover:bg-neutral-700 hover:shadow-sm transition-all group/item">
                            <div class="flex min-w-0 items-center gap-3 flex-1">
                                <v-icon name="hi-menu" scale="0.8"
                                    class="shrink-0 text-gray-400 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                                <div class="min-w-0 flex-1">
                                    <template v-if="editingId === element.id">
                                        <InlineBudgetEditor v-model:name="editingName" v-model:budget="editingBudget"
                                            :loading="loadingInline" :period="element.budget_period"
                                            @save="saveInline(element)" @cancel="cancelInline" />
                                    </template>
                                    <template v-else>
                                        <div class="flex min-w-0 items-center gap-2">
                                            <p class="min-w-0 truncate text-sm font-semibold text-gray-800 dark:text-neutral-200 cursor-pointer hover:text-primary transition-colors"
                                                @click="$emit('edit-category', element)">
                                                {{ element.name }}
                                            </p>
                                            <button type="button"
                                                class="shrink-0 text-gray-300 hover:text-primary transition-colors"
                                                :title="`Ver movimientos de ${element.name}`"
                                                :aria-label="`Ver movimientos de ${element.name}`"
                                                @click.stop="emit('view-transactions', element)"
                                                @mousedown.stop>
                                                <v-icon name="oi-eye" scale="0.8" />
                                            </button>
                                        </div>
                                        <div class="mt-1">
                                            <div class="flex items-center gap-1.5 cursor-pointer group/budget"
                                                :title="`Editar el presupuesto mensual de ${element.name}`"
                                                @click.stop="startInline(element)">
                                                <v-icon
                                                    :name="statusIcon(categoryStatus(element))"
                                                    :class="statusIconClass(categoryStatus(element))"
                                                    :title="statusLabel(categoryStatus(element))"
                                                    :aria-label="statusLabel(categoryStatus(element))"
                                                    role="img"
                                                    scale="0.8" />
                                                <p
                                                    class="text-[10px] text-gray-500 font-bold group-hover/budget:text-primary transition-colors">
                                                    <span class="text-gray-700 dark:text-neutral-200">{{ formatCurrency(element.spent) }}</span>
                                                    <span v-if="hasBudget(element)" class="normal-case font-medium">&nbsp;de {{ formatCurrency(element.budget_in_window) }}</span>
                                                    <span v-else class="normal-case font-medium">&nbsp;Sin presupuesto</span>
                                                </p>
                                                <v-icon name="fa-edit" scale="0.6"
                                                    class="text-gray-300 group-hover/item:text-orange-400 transition-colors" />
                                            </div>
                                        </div>
                                    </template>
                                </div>
                            </div>
                            <div class="text-right" v-if="editingId !== element.id">
                                <p class="text-xs font-bold text-primary">{{ shareOfBand(element) }}%</p>
                                <p class="text-[10px] text-gray-400">del grupo</p>
                            </div>
                        </div>
                    </template>
                    <template #footer>
                        <div v-if="shownRhythmCategories.length === 0"
                            class="text-center py-8 text-gray-400 text-xs border-2 border-dashed border-gray-100 dark:border-neutral-700 rounded-lg bg-gray-50/50 dark:bg-neutral-800/30 mt-2">
                            Arrastra categorías aquí
                        </div>
                    </template>
                </draggable>
            </div>

            <!--
                Los sobres anuales viven en la misma tarjeta porque siguen perteneciendo
                a la banda —salud es una necesidad— y su doceavo ya cuenta en
                "Configurado %". Lo que se separa es la BARRA: un sobre se consume a
                saltos, y promediarlo contra un mes produce una advertencia sobre un
                presupuesto que nadie pasó. Por eso cada sobre lleva su propia línea con
                su consumo del año y no hay barra agregada para el grupo.
            -->
            <template v-if="envelopeCategories.length > 0">
                <div class="mt-3 mb-3 flex flex-wrap items-stretch gap-2">
                    <button
                        class="flex min-w-0 flex-1 items-center gap-2 text-sm text-amber-600 hover:text-amber-700 font-medium py-2 px-3 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-all duration-300 border border-transparent hover:border-amber-200"
                        @click="envelopesExpanded = !envelopesExpanded">
                        <v-icon :name="envelopesExpanded ? 'hi-chevron-down' : 'hi-chevron-right'" scale="0.95" />
                        <span>{{ budgetedEnvelopeCount }} sobres anuales</span>
                    </button>
                    <button v-if="unbudgetedEnvelopeCount > 0" type="button"
                        class="flex shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 border border-transparent hover:border-amber-200 transition-all"
                        :aria-pressed="showUnbudgetedEnvelope"
                        :title="showUnbudgetedEnvelope ? 'Ocultar sobres sin presupuesto' : 'Mostrar sobres sin presupuesto'"
                        @click="toggleUnbudgetedEnvelope">
                        <v-icon :name="showUnbudgetedEnvelope ? 'hi-x' : 'hi-plus'" scale="0.8" />
                        {{ showUnbudgetedEnvelope ? 'Ocultar' : addLabel(unbudgetedEnvelopeCount, unbudgetedEnvelopeSpent) }}
                    </button>
                </div>

                <div v-show="envelopesExpanded" class="flex flex-col">
                    <draggable v-model="shownEnvelopeCategories" group="categories" item-key="id"
                        class="space-y-2" ghost-class="opacity-50" drag-class="rotate-2" @change="onDragChange">
                        <template #item="{ element }">
                            <div
                                class="flex min-w-0 items-center justify-between p-3 bg-amber-50/40 dark:bg-amber-900/10 rounded-lg border border-amber-100 dark:border-amber-900/40 cursor-move hover:bg-white dark:hover:bg-neutral-700 hover:shadow-sm transition-all group/item">
                                <div class="flex min-w-0 items-center gap-3 flex-1">
                                    <v-icon name="hi-menu" scale="0.8"
                                        class="shrink-0 text-gray-400 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                                    <div class="min-w-0 flex-1">
                                        <template v-if="editingId === element.id">
                                            <InlineBudgetEditor v-model:name="editingName"
                                                v-model:budget="editingBudget" :loading="loadingInline"
                                                :period="element.budget_period" @save="saveInline(element)"
                                                @cancel="cancelInline" />
                                        </template>
                                        <template v-else>
                                            <div class="flex min-w-0 items-center gap-2">
                                                <p class="min-w-0 truncate text-sm font-semibold text-gray-800 dark:text-neutral-200 cursor-pointer hover:text-primary transition-colors"
                                                    @click="$emit('edit-category', element)">
                                                    {{ element.name }}
                                                </p>
                                                <span
                                                    class="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                                    Al año
                                                </span>
                                                <button type="button"
                                                    class="shrink-0 text-gray-300 hover:text-primary transition-colors"
                                                    :title="`Ver movimientos de ${element.name}`"
                                                    :aria-label="`Ver movimientos de ${element.name}`"
                                                    @click.stop="emit('view-transactions', element)"
                                                    @mousedown.stop>
                                                    <v-icon name="oi-eye" scale="0.8" />
                                                </button>
                                            </div>
                                            <div class="mt-1">
                                                <div class="flex items-center gap-1.5 cursor-pointer group/budget"
                                                    :title="`Editar el monto anual de ${element.name}`"
                                                    @click.stop="startInline(element)">
                                                    <v-icon
                                                        :name="statusIcon(envelopeStatus(element))"
                                                        :class="statusIconClass(envelopeStatus(element))"
                                                        :title="statusLabel(envelopeStatus(element))"
                                                        :aria-label="statusLabel(envelopeStatus(element))"
                                                        role="img"
                                                        scale="0.8" />
                                                    <p
                                                        class="text-[10px] text-gray-500 font-bold group-hover/budget:text-primary transition-colors">
                                                        <span class="text-gray-700 dark:text-neutral-200">{{ formatCurrency(element.spent) }}</span>
                                                        <span v-if="hasBudget(element)" class="normal-case font-medium">&nbsp;de {{ formatCurrency(element.budget_in_window) }}</span>
                                                        <span v-else class="normal-case font-medium">&nbsp;Sin presupuesto</span>
                                                    </p>
                                                    <v-icon name="fa-edit" scale="0.6"
                                                        class="text-gray-300 group-hover/item:text-orange-400 transition-colors" />
                                                </div>
                                            </div>
                                        </template>
                                    </div>
                                </div>
                                <div class="text-right" v-if="editingId !== element.id">
                                    <p class="text-[10px] text-gray-400">del sobre</p>
                                </div>
                            </div>
                        </template>
                    </draggable>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import draggable from 'vuedraggable';
import type { IParetoCategory } from '@/interfaces/IPareto';
import CategoryRepository from "@/repositories/CategoryRepository";
import { useToast } from 'vue-toastification';
import InlineBudgetEditor from '@/views/pareto/components/InlineBudgetEditor.vue';
import { describeBand, usagePercentage } from '@/utils/paretoBand';

const props = defineProps<{
    id: number;
    name: string;
    percentage: number;
    actualPercentage: number;
    budget: number;
    spent: number;
    percentageSpent: number;
    categories: IParetoCategory[];
}>();

const emit = defineEmits(['edit', 'category-reassigned', 'edit-category', 'refresh', 'view-transactions']);

const toast = useToast();
const expanded = ref(true);
const envelopesExpanded = ref(true);
const showUnbudgetedRhythm = ref(false);
const showUnbudgetedEnvelope = ref(false);

const isEnvelope = (category: IParetoCategory) => category.budget_period === 'yearly';
const hasBudget = (category: IParetoCategory) =>
    Number.isFinite(category.budget_in_window) && category.budget_in_window > 0;

// Dos listas, dos `draggable`, mismo `group`: mover entre bandas sigue funcionando
// para ambas. El destino no cambia el periodo de la categoría, así que tras el
// refresh la fila reaparece en la lista que le corresponde por su `budget_period`.
const rhythmCategories = ref<IParetoCategory[]>(props.categories.filter(c => !isEnvelope(c)));
const envelopeCategories = ref<IParetoCategory[]>(props.categories.filter(isEnvelope));

// Listas visibles: por defecto solo las que tienen presupuesto. El `draggable`
// trabaja sobre estas para que su modelo y el DOM siempre coincidan.
const shownRhythmCategories = ref<IParetoCategory[]>(rhythmCategories.value.filter(hasBudget));
const shownEnvelopeCategories = ref<IParetoCategory[]>(envelopeCategories.value.filter(hasBudget));

const budgetedRhythmCount = computed(() => rhythmCategories.value.filter(hasBudget).length);
const unbudgetedRhythmCount = computed(() => rhythmCategories.value.length - budgetedRhythmCount.value);
const budgetedEnvelopeCount = computed(() => envelopeCategories.value.filter(hasBudget).length);
const unbudgetedEnvelopeCount = computed(() => envelopeCategories.value.length - budgetedEnvelopeCount.value);
const unbudgetedRhythmSpent = computed(() =>
    rhythmCategories.value.filter((category) => !hasBudget(category))
        .reduce((sum, category) => sum + Number(category.spent || 0), 0)
);
const unbudgetedEnvelopeSpent = computed(() =>
    envelopeCategories.value.filter((category) => !hasBudget(category))
        .reduce((sum, category) => sum + Number(category.spent || 0), 0)
);

const toggleUnbudgetedRhythm = () => {
    showUnbudgetedRhythm.value = !showUnbudgetedRhythm.value;
    shownRhythmCategories.value = showUnbudgetedRhythm.value
        ? [...rhythmCategories.value]
        : rhythmCategories.value.filter(hasBudget);
};

const toggleUnbudgetedEnvelope = () => {
    showUnbudgetedEnvelope.value = !showUnbudgetedEnvelope.value;
    shownEnvelopeCategories.value = showUnbudgetedEnvelope.value
        ? [...envelopeCategories.value]
        : envelopeCategories.value.filter(hasBudget);
};

const editingId = ref<number | null>(null);
const editingName = ref('');
const editingBudget = ref(0);
const loadingInline = ref(false);

const startInline = (category: IParetoCategory) => {
    editingId.value = category.id;
    editingName.value = category.name;
    // El monto crudo, no el de la ventana: es lo que se reescribe en la columna.
    editingBudget.value = category.monthly_budget;
};

const cancelInline = () => {
    editingId.value = null;
};

const saveInline = async (category: IParetoCategory) => {
    if (loadingInline.value) return;

    loadingInline.value = true;
    try {
        // `budget_period` se omite a propósito: la API lo valida con `sometimes` y
        // deja el guardado como está. Mandarlo desde acá obligaría a este editor a
        // decidir un periodo que nunca preguntó.
        await CategoryRepository.update(category.id, {
            name: editingName.value,
            monthly_budget: editingBudget.value,
            type: category.type,
            pareto_classification_id: props.id
        });
        toast.success("Categoría actualizada");
        editingId.value = null;
        emit('refresh');
    } catch (error) {
        console.error("Error updating category inline:", error);
        toast.error("Error al actualizar la categoría");
    } finally {
        loadingInline.value = false;
    }
};

watch(() => props.categories, (newVal) => {
    rhythmCategories.value = newVal.filter(c => !isEnvelope(c));
    envelopeCategories.value = newVal.filter(isEnvelope);
    shownRhythmCategories.value = showUnbudgetedRhythm.value
        ? [...rhythmCategories.value]
        : rhythmCategories.value.filter(hasBudget);
    shownEnvelopeCategories.value = showUnbudgetedEnvelope.value
        ? [...envelopeCategories.value]
        : envelopeCategories.value.filter(hasBudget);
}, { deep: true });

/** Lo unico que vuedraggable emite y a esta tarjeta le importa: que llego un item. */
interface DragChangeEvent {
    added?: { element: IParetoCategory };
}

const onDragChange = (evt: DragChangeEvent) => {
    if (evt.added) {
        emit('category-reassigned', {
            categoryId: evt.added.element.id,
            newParetoId: props.id
        });
    }
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
};

const addLabel = (count: number, spent: number) =>
    spent > 0 ? `Agregar (${count} · ${formatCurrency(spent)})` : `Agregar (${count})`;

/** Peso de la categoría dentro de la barra de la banda, en la misma ventana. */
const shareOfBand = (category: IParetoCategory) => {
    if (!props.budget) return 0;
    return ((category.budget_in_window * 100) / props.budget).toFixed(1);
};

/** Cuánto del sobre se consumió en el año. No es un porcentaje de la banda. */
const envelopeUsage = (category: IParetoCategory) => usagePercentage(category.spent, category.budget_in_window);

/** Consumo de una categoria mensual contra su presupuesto de la ventana. */
const categoryUsage = (category: IParetoCategory) => usagePercentage(category.spent, category.budget_in_window);


/**
 * Los umbrales salieron de acá a `utils/paretoBand`. La vista movil dibuja la
 * misma banda en otra forma, y dos copias del 80 y del 100 son dos numeros que
 * hay que acordarse de cambiar juntos.
 *
 * `unbudgeted` es la unica novedad para esta tarjeta: una banda sin presupuesto
 * pintaba la barra de verde, que afirma que va bien contra un plan que no
 * existe.
 */
const PROGRESS_COLORS = {
    'on-track': 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.3)]',
    warning: 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.3)]',
    over: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]',
    unbudgeted: 'bg-gray-300 dark:bg-neutral-600'
} as const;

const progressColor = computed(
    () => PROGRESS_COLORS[describeBand(props.spent, props.budget, props.percentageSpent).status]
);

const categoryStatus = (category: IParetoCategory) =>
    describeBand(category.spent, category.budget_in_window, categoryUsage(category)).status;

const envelopeStatus = (category: IParetoCategory) =>
    describeBand(category.spent, category.budget_in_window, envelopeUsage(category)).status;

/**
 * Un icono en vez de una barra por categoria: el estado se lee de un vistazo
 * sin competir con la barra general de la banda. La forma (check, alerta, x)
 * no depende solo del color. El texto tambien lleva el porcentaje.
 */
const STATUS_ICONS = {
    'on-track': 'hi-check-circle',
    warning: 'hi-exclamation-circle',
    over: 'hi-x-circle',
    unbudgeted: 'hi-minus-circle'
} as const;

const STATUS_ICON_CLASSES = {
    'on-track': 'text-green-600',
    warning: 'text-orange-500',
    over: 'text-red-500',
    unbudgeted: 'text-gray-400 dark:text-neutral-500'
} as const;

const STATUS_LABELS = {
    'on-track': 'En ritmo',
    warning: 'Cerca del limite',
    over: 'Excedido',
    unbudgeted: 'Sin presupuesto'
} as const;

const statusIcon = (status: keyof typeof STATUS_ICONS) => STATUS_ICONS[status];

const statusIconClass = (status: keyof typeof STATUS_ICON_CLASSES) => STATUS_ICON_CLASSES[status];

const statusLabel = (status: keyof typeof STATUS_LABELS) => STATUS_LABELS[status];

const percentageDiffClass = computed(() => {
    const diff = Math.abs(props.actualPercentage - props.percentage);
    if (diff <= 2) return 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 border-green-100 dark:border-green-800';
    if (diff <= 5) return 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400 border-yellow-100 dark:border-yellow-800';
    return 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 border-red-100 dark:border-red-800';
});
</script>
