<!--
    Lo que en escritorio se hace arrastrando.

    Arrastrar una categoria de una banda a otra es imposible en un telefono, y
    no por como esta programado: en una sola columna la banda destino esta a
    miles de pixeles de scroll de la de origen, asi que el gesto nunca tiene las
    dos puntas en pantalla. Encima el `touchstart` de la lista compite con el
    scroll de la pagina.

    Una hoja con las bandas listadas resuelve lo mismo con un toque, y ademas
    dice a donde se puede mover —el drag nunca lo dijo: habia que descubrirlo
    arrastrando.
-->
<template>
    <BaseBottomSheet :title="category.name" :description="subtitle" @close="emit('close')">
        <div class="space-y-5 pb-2">
            <div class="space-y-3">
                <div>
                    <label :for="nameId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                        Nombre
                    </label>
                    <input :id="nameId" v-model="draftName" type="text" :disabled="loading"
                        class="form-input min-h-[44px] w-full rounded-xl text-sm" />
                </div>

                <div>
                    <label :for="budgetId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                        {{ isEnvelope ? 'Presupuesto anual' : 'Presupuesto mensual' }}
                    </label>
                    <div class="relative">
                        <span
                            class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-bold text-gray-400">
                            S/
                        </span>
                        <input :id="budgetId" v-model.number="draftBudget" type="number" inputmode="decimal"
                            :disabled="loading"
                            class="form-input min-h-[44px] w-full rounded-xl !pl-10 text-sm font-bold tabular-nums" />
                    </div>
                    <!--
                        El periodo se muestra pero no se edita: cambiarlo altera
                        como se compara la categoria contra el mes entero, y esa
                        decision merece el modal completo, no un toque al pasar.
                    -->
                    <p v-if="isEnvelope" class="mt-1.5 text-xs text-gray-500 dark:text-neutral-400">
                        Es un sobre anual. El monto cubre todo el año, no el mes.
                    </p>
                </div>
            </div>

            <div>
                <p class="mb-2 text-sm font-semibold text-gray-700 dark:text-neutral-300">Banda</p>
                <ul class="space-y-2">
                    <li v-for="band in bands" :key="band.id">
                        <button type="button" :disabled="loading"
                            class="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 text-left text-sm transition-colors disabled:opacity-50"
                            :class="band.id === currentBandId
                                ? 'border-primary bg-primary/10 font-bold text-primaryDeep dark:text-primary'
                                : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-700/50'"
                            :aria-current="band.id === currentBandId ? 'true' : undefined"
                            @click="onPickBand(band.id)">
                            <span class="truncate">{{ band.name }}</span>
                            <v-icon v-if="band.id === currentBandId" name="ri-checkbox-circle-line" scale="0.9"
                                aria-hidden="true" />
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <template #actions>
            <div class="flex flex-col gap-2">
                <button type="button"
                    class="btn-outline flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                    :disabled="loading" @click="emit('view-transactions')">
                    <v-icon name="oi-eye" scale="0.9" aria-hidden="true" />
                    Ver movimientos
                </button>
                <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                    :disabled="loading || !isDirty" @click="emit('save', { name: draftName, budget: draftBudget })">
                    {{ loading ? 'Guardando…' : 'Guardar cambios' }}
                </button>
            </div>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type { IParetoCategory } from '@/interfaces/IPareto';
import { formatCurrency } from '@/utils/formatters';

const props = defineProps<{
    category: IParetoCategory;
    bands: { id: number; name: string }[];
    currentBandId: number;
    loading: boolean;
}>();

const emit = defineEmits<{
    close: [];
    save: [payload: { name: string; budget: number }];
    move: [paretoId: number];
    'view-transactions': [];
}>();

const nameId = useId();
const budgetId = useId();

const isEnvelope = computed(() => props.category.budget_period === 'yearly');

// El monto CRUDO, nunca el escalado a la ventana del filtro: es el que se
// reescribe en la columna. `budget_in_window` sirve para mostrar, no para
// sembrar un input que despues se guarda.
const draftName = ref(props.category.name);
const draftBudget = ref(props.category.monthly_budget);

const isDirty = computed(
    () => draftName.value !== props.category.name || draftBudget.value !== props.category.monthly_budget
);

const subtitle = computed(
    () => `${formatCurrency(props.category.spent)} de ${formatCurrency(props.category.budget_in_window)}`
);

/** Tocar la banda en la que ya esta no es un movimiento: es un no-op. */
const onPickBand = (paretoId: number) => {
    if (paretoId === props.currentBandId) return;
    emit('move', paretoId);
};
</script>
