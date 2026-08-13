<template>
    <div class="p-5 max-w-3xl">
        <header class="mb-6">
            <h1 class="text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">
                Posibles duplicados
            </h1>
            <p class="mt-2 text-sm text-gray-500 dark:text-neutral-400">
                Un mismo pago puede llegar dos veces: por la foto que le mandas al bot y por el
                Excel de Yape. Los que llegan con segundos de diferencia los unimos solos;
                cuando la coincidencia no alcanza, te preguntamos.
            </p>
        </header>

        <p v-if="loading" class="text-sm text-gray-500 dark:text-neutral-400" role="status">
            Buscando posibles duplicados…
        </p>

        <p v-else-if="error" role="alert" class="text-sm text-red-500">
            {{ error }}
            <button type="button" class="ml-2 font-bold text-primary hover:underline" @click="load">
                Reintentar
            </button>
        </p>

        <section v-else-if="hasNothingToShow"
            class="rounded-2xl border border-primary/30 bg-primary/5 p-4"
            aria-live="polite">
            <div class="flex items-start gap-3">
                <v-icon name="ri-checkbox-circle-line" scale="1.2" class="text-primary shrink-0 mt-0.5" />
                <div>
                    <h2 class="text-sm font-bold text-gray-900 dark:text-neutral-100">
                        No hay nada por revisar
                    </h2>
                    <p class="mt-1 text-sm text-gray-600 dark:text-neutral-300">
                        Ningún movimiento parece estar cargado dos veces.
                    </p>
                </div>
            </div>
        </section>

        <template v-else>
            <section v-if="pendingCount > 0" class="mb-8">
                <h2 class="mb-2 text-sm font-black uppercase tracking-wide text-gray-900 dark:text-neutral-100">
                    Necesitan tu decisión
                </h2>

                <!-- Mientras un par sigue pendiente los dos movimientos siguen sumando.
                     Callarlo dejaria al usuario mirando un total que no entiende. -->
                <p class="mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 p-3 text-sm text-amber-700 dark:text-amber-500"
                    role="status">
                    Hasta que decidas, estos movimientos siguen sumando dos veces en tus reportes.
                </p>

                <ul class="space-y-4">
                    <li v-for="candidate in candidates" :key="candidate.id">
                        <DuplicateCandidateCard
                            :candidate="candidate"
                            :resolving="isResolving(candidate.id)"
                            @confirm="confirm(candidate.id)"
                            @reject="reject(candidate.id)" />
                    </li>
                </ul>
            </section>

            <section v-if="autoMergedCount > 0">
                <h2 class="mb-2 text-sm font-black uppercase tracking-wide text-gray-900 dark:text-neutral-100">
                    Unificados automáticamente
                </h2>
                <p class="mb-4 text-sm text-gray-500 dark:text-neutral-400">
                    Llegaron con segundos de diferencia, así que los unimos sin preguntarte.
                    Si alguno estuvo mal, sepáralo y vuelve a contar por separado.
                </p>

                <ul class="space-y-4">
                    <li v-for="candidate in autoMerged" :key="candidate.id">
                        <DuplicateCandidateCard
                            mode="merged"
                            :candidate="candidate"
                            :resolving="isResolving(candidate.id)"
                            @undo="undo(candidate.id)" />
                    </li>
                </ul>
            </section>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { useReconciliation } from "@/composables/useReconciliation";
import DuplicateCandidateCard from "./components/DuplicateCandidateCard.vue";

const {
    loading,
    error,
    candidates,
    autoMerged,
    pendingCount,
    autoMergedCount,
    hasNothingToShow,
    isResolving,
    load,
    confirm,
    reject,
    undo
} = useReconciliation();
</script>
