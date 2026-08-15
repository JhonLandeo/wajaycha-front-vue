<template>
    <div class="p-5 max-w-3xl">
        <header class="mb-6">
            <h1 class="text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">
                Posibles duplicados
            </h1>
            <!-- Las tres puertas van nombradas y no resumidas: el usuario reconoce el
                 par por donde entro cada lado, y la tarjeta rotula justamente eso. -->
            <p class="mt-2 text-sm text-gray-500 dark:text-neutral-400">
                Un mismo pago puede llegar más de una vez: por la foto que le mandas al bot,
                por el Excel de Yape y por el estado de cuenta del banco. Cuando no queda
                duda los unimos solos; cuando la coincidencia no alcanza, te preguntamos.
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
                <!-- Esta lista ya no recibe el caso frecuente: los pagos de Yape contra el
                     estado de cuenta se resuelven solos. Lo que llega aca es lo que de
                     verdad no se puede decidir sin una persona, y por eso deberia ser corto. -->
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

            <AutoMergedReceipt v-if="autoMergedCount > 0"
                :candidates="autoMerged"
                :resolving-ids="resolving"
                @undo="undo" />
        </template>
    </div>
</template>

<script lang="ts" setup>
import { useReconciliation } from "@/composables/useReconciliation";
import DuplicateCandidateCard from "./components/DuplicateCandidateCard.vue";
import AutoMergedReceipt from "./components/AutoMergedReceipt.vue";

const {
    loading,
    error,
    candidates,
    autoMerged,
    pendingCount,
    autoMergedCount,
    hasNothingToShow,
    resolving,
    isResolving,
    load,
    confirm,
    reject,
    undo
} = useReconciliation();
</script>
