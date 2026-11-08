<template>
    <BaseDrawer :model-value="show" :title="title" @update:model-value="onUpdate">
        <div class="space-y-3">
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-400">
                {{ periodLabel }}
            </p>

            <div v-if="isEnvelope"
                class="rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-900/10">
                <div class="flex items-center justify-between gap-3">
                    <p class="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        Año {{ year ?? '—' }}
                    </p>
                    <span v-if="monthName"
                        class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                        {{ monthName }}
                    </span>
                </div>
                <p class="mt-1 text-sm font-bold text-gray-900 dark:text-neutral-100">
                    {{ formatCurrency(category?.spent ?? 0) }} de
                    {{ formatCurrency(category?.budget_in_window ?? 0) }} en el año
                </p>
            </div>

            <div v-if="loading" class="py-10 text-center text-sm text-gray-500 dark:text-neutral-400">
                Cargando movimientos…
            </div>

            <div v-else-if="error" role="alert" class="py-10 text-center text-sm text-red-600 dark:text-red-400">
                {{ error }}
            </div>

            <template v-else>
                <p class="text-xs text-gray-500 dark:text-neutral-400">
                    {{ totalLabel }}
                </p>

                <ul v-if="transactions.length" class="divide-y divide-gray-100 dark:divide-neutral-700">
                    <li v-for="transaction in transactions" :key="transaction.id"
                        class="flex items-center justify-between gap-3 py-3"
                        :class="isSelectedMonth(transaction) ? 'bg-amber-50/70 dark:bg-amber-900/10' : ''">
                        <div class="min-w-0">
                            <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">
                                {{ transaction.detail_name }}
                            </p>
                            <p class="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">
                                {{ formatShortDate(transaction.date_operation) }}
                            </p>
                        </div>
                        <span class="shrink-0 text-sm font-bold tabular-nums"
                            :class="isIncome(transaction) ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'">
                            {{ signedAmount(transaction) }}
                        </span>
                    </li>
                </ul>

                <p v-else class="py-10 text-center text-sm text-gray-500 dark:text-neutral-400">
                    No hay movimientos en este periodo.
                </p>
            </template>
        </div>

        <template #footer>
            <router-link :to="transactionsRoute"
                class="btn-outline flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold">
                Abrir en Movimientos
                <v-icon name="hi-chevron-right" scale="0.9" aria-hidden="true" />
            </router-link>
        </template>
    </BaseDrawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import BaseDrawer from '@/components/BaseDrawer.vue';
import TransactionRepository from '@/repositories/TransactionRepository';
import type { IParetoCategory } from '@/interfaces/IPareto';
import type { ITransaction } from '@/interfaces/ITransaction';
import { formatCurrency, formatShortDate } from '@/utils/formatters';

const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const props = defineProps<{
    show: boolean;
    category: IParetoCategory | null;
    year: number | null;
    month: number | null;
    transactionsRoute: RouteLocationRaw;
}>();

const emit = defineEmits<{ close: [] }>();

const transactions = ref<ITransaction[]>([]);
const total = ref(0);
const loading = ref(false);
const error = ref<string | null>(null);

const title = computed(() => props.category?.name ?? 'Movimientos');
const isEnvelope = computed(() => props.category?.budget_period === 'yearly');
const monthName = computed(() => (props.month ? MONTHS[props.month - 1] : null));

const periodLabel = computed(() => {
    if (!props.year) return 'Todo el histórico';
    if (isEnvelope.value) return `Año ${props.year}`;
    if (props.month) return `${MONTHS[props.month - 1]} de ${props.year}`;
    return `Año ${props.year}`;
});

const totalLabel = computed(() => {
    const count = total.value;
    const suffix = isEnvelope.value && props.year ? ' en el año' : '';
    return `${count} movimiento${count === 1 ? '' : 's'}${suffix}`;
});

/** El mes elegido solo se resalta: en un sobre la lista trae el año completo. */
const isSelectedMonth = (transaction: ITransaction): boolean => {
    if (!isEnvelope.value || !props.month) return false;

    const [year, month] = (transaction.date_operation ?? '').slice(0, 7).split('-').map(Number);

    return month === props.month && (!props.year || year === props.year);
};

const isIncome = (transaction: ITransaction) => transaction.type_transaction === 'income';

const signedAmount = (transaction: ITransaction) =>
    `${isIncome(transaction) ? '+' : '-'}${formatCurrency(Math.abs(Number(transaction.amount)))}`;

const onUpdate = (value: boolean) => {
    if (!value) emit('close');
};

const load = async () => {
    const category = props.category;
    if (!category) return;

    loading.value = true;
    error.value = null;

    try {
        const { data } = await TransactionRepository.index({
            per_page: 50,
            page: 1,
            category: category.id,
            year: props.year,
            month: isEnvelope.value ? null : props.month
        });
        transactions.value = data.data ?? [];
        total.value = data.total ?? 0;
    } catch {
        transactions.value = [];
        total.value = 0;
        error.value = 'No pudimos cargar los movimientos.';
    } finally {
        loading.value = false;
    }
};

watch(
    [() => props.show, () => props.category?.id, () => props.year, () => props.month],
    ([show]) => {
        if (show) load();
    },
    { immediate: true }
);
</script>
