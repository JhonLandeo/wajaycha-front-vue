<template>
    <section>
        <h2 class="mb-2 text-sm font-black uppercase tracking-wide text-gray-900 dark:text-neutral-100">
            Unificados automáticamente
        </h2>

        <div class="rounded-2xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm">
            <!-- Un acierto del sistema no debería costarle atención al usuario. Esta
                 línea es un recibo, no una tarea: lo que garantiza el diseño es que el
                 usuario PUEDA ver lo que se unificó, no que TENGA que revisarlo. -->
            <button type="button"
                class="flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left"
                :aria-expanded="expanded"
                :aria-controls="detailId"
                @click="expanded = !expanded">
                <span class="min-w-0">
                    <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
                        {{ summary }}
                    </span>
                    <span class="mt-1 block text-xs text-gray-500 dark:text-neutral-400">
                        Ninguno se borró. Ábrelo solo si algo no te cuadra.
                    </span>
                </span>

                <v-icon :name="expanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'"
                    scale="1.2"
                    class="shrink-0 text-gray-400 dark:text-neutral-500" />
            </button>

            <!-- El contenedor existe siempre para que `aria-controls` apunte a algo real;
                 las tarjetas se montan recién al abrir, que es lo que evita construir
                 cientos de nodos que nadie pidió. -->
            <div :id="detailId">
                <div v-if="expanded" class="border-t border-gray-200 dark:border-neutral-700 p-4">
                    <!-- El motivo más frecuente es el estructural y por eso va primero: Yape lo
                         emite el BCP, así que un pago con la tarjeta ESTÁ en el estado de cuenta
                         por definición, no por parecido. Si se toca una regla en
                         DuplicateCandidateDetector, este texto es parte del cambio. -->
                    <p class="mb-4 text-sm text-gray-500 dark:text-neutral-400">
                        Los unimos sin preguntarte porque no quedaba duda: tu Yape se descuenta de
                        tu tarjeta, así que un pago del mismo día y monto que aparece en el estado
                        de cuenta es el mismo. Si alguno estuvo mal, sepáralo y vuelve a contar
                        por separado.
                    </p>

                    <ul class="space-y-4">
                        <li v-for="candidate in candidates" :key="candidate.id">
                            <DuplicateCandidateCard
                                mode="merged"
                                :candidate="candidate"
                                :resolving="resolvingIds.includes(candidate.id)"
                                @undo="emit('undo', candidate.id)" />
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import DuplicateCandidateCard from "./DuplicateCandidateCard.vue";
import type { IReconciliationCandidate } from "@/interfaces/IReconciliation";

const props = defineProps<{
    candidates: IReconciliationCandidate[];
    /** Ids con una petición en vuelo, para desactivar sólo esa tarjeta. */
    resolvingIds: number[];
}>();

const emit = defineEmits<{
    (event: 'undo', id: number): void;
}>();

const detailId = useId();

/**
 * Plegado al entrar, y a propósito.
 *
 * Una unificación correcta es el caso que más ocurre y el que mejor funciona. Al
 * renderizarla como una lista de tarjetas con botón, la pantalla le decía al
 * usuario que tenía decenas de cosas por revisar justo donde no había ninguna.
 */
const expanded = ref(false);

const summary = computed(() => {
    const total = props.candidates.length;

    return total === 1
        ? 'Unificamos 1 movimiento que llegó dos veces'
        : `Unificamos ${total} movimientos que llegaron dos veces`;
});
</script>
