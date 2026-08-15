<template>
    <article class="rounded-2xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 shadow-sm">
        <header class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="text-sm font-bold text-gray-900 dark:text-neutral-100">
                {{ amount }}
            </h2>
            <span class="text-xs text-gray-500 dark:text-neutral-400">
                {{ typeLabel }}
            </span>
        </header>

        <div class="mt-4 grid gap-3 md:grid-cols-2">
            <!-- Las dos descripciones son justamente las que no coinciden. Verlas
                 juntas es lo unico que permite decidir. -->
            <section v-for="side in sides" :key="side.movement.id"
                class="rounded-xl bg-gray-50 dark:bg-neutral-900 p-3">
                <p class="text-xs font-bold uppercase tracking-wide text-primary">
                    {{ side.origin }}
                </p>
                <p class="mt-1 text-sm font-medium text-gray-900 dark:text-neutral-100 break-words">
                    {{ side.movement.description ?? 'Sin descripción' }}
                </p>
                <p class="mt-1 text-xs text-gray-500 dark:text-neutral-400 tabular-nums">
                    {{ formatMoment(side.movement.date_operation) }}
                </p>
                <p v-if="side.movement.message"
                    class="mt-1 text-xs text-gray-500 dark:text-neutral-400 break-words">
                    {{ side.movement.message }}
                </p>
            </section>
        </div>

        <div v-if="mode === 'ask'" class="mt-4 flex flex-col sm:flex-row gap-3">
            <button type="button" class="btn-primary" :disabled="resolving" @click="emit('confirm')">
                <v-icon name="ri-links-line" scale="1.1" />
                Es el mismo movimiento
            </button>
            <button type="button" class="btn-outline" :disabled="resolving" @click="emit('reject')">
                <v-icon name="ri-scissors-cut-line" scale="1.1" />
                Son distintos
            </button>
        </div>

        <!-- Ya unificado. La unica accion que falta es la que revierte, porque una
             decision automatica sin vuelta atras es una decision en silencio. -->
        <div v-else class="mt-4">
            <button type="button" class="btn-outline" :disabled="resolving" @click="emit('undo')">
                <v-icon name="ri-scissors-cut-line" scale="1.1" />
                No era el mismo, sepáralos
            </button>
        </div>

        <p class="mt-3 text-xs text-gray-500 dark:text-neutral-400">
            {{ footnote }}
        </p>
    </article>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { IReconciliationCandidate } from "@/interfaces/IReconciliation";

const props = withDefaults(defineProps<{
    candidate: IReconciliationCandidate;
    resolving: boolean;
    /** `ask` espera una decision; `merged` muestra una que el sistema ya tomo. */
    mode?: 'ask' | 'merged';
}>(), { mode: 'ask' });

const emit = defineEmits<{
    (event: 'confirm'): void;
    (event: 'reject'): void;
    (event: 'undo'): void;
}>();

const footnote = computed(() =>
    props.mode === 'ask'
        ? 'Si los unes, guardamos los dos registros y contamos uno solo. No se borra nada.'
        : 'Guardamos los dos registros y contamos uno solo. Ningún movimiento se borró.'
);

const SOURCE_LABELS: Record<string, string> = {
    capture: 'Foto por Telegram',
    import_app: 'Excel de Yape',
    import_statement: 'Estado de cuenta',
    yape_matched: 'Yape conciliado',
    manual: 'Cargado a mano'
};

/** Un `source_type` nuevo en el backend no puede dejar la tarjeta en blanco. */
const originOf = (sourceType: string) => SOURCE_LABELS[sourceType] ?? 'Otro origen';

const sides = computed(() => [
    { origin: originOf(props.candidate.candidate.source_type), movement: props.candidate.candidate },
    { origin: originOf(props.candidate.transaction.source_type), movement: props.candidate.transaction }
]);

// El monto es identico en ambos lados: es una de las tres cosas por las que se
// cruzaron. Se muestra una sola vez, arriba.
const amount = computed(() => formatCurrency(Number(props.candidate.transaction.amount)));

const typeLabel = computed(() =>
    props.candidate.transaction.type_transaction === 'income' ? 'Ingreso' : 'Gasto'
);

const formatMoment = (iso: string) =>
    new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(iso));
</script>
