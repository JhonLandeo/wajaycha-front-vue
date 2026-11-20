<template>
    <BaseBottomSheet :title="category.name" :description="subtitle" @close="emit('close')">
        <div class="space-y-5 pb-2">
            <div class="space-y-3">
                <Field label="Nombre">
                    <template #default="{ id }">
                        <input :id="id" v-model="draftName" type="text" :disabled="loading"
                            class="form-input min-h-11 w-full rounded-xl text-sm" />
                    </template>
                </Field>

                <Field
                    :label="isEnvelope ? 'Presupuesto anual' : 'Presupuesto mensual'"
                    :hint="isEnvelope ? 'Es un sobre anual. El monto cubre todo el año, no el mes.' : ''">
                    <template #default="{ id }">
                        <div class="relative">
                            <span
                                class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-bold text-ink-faint">
                                S/
                            </span>
                            <input :id="id" v-model.number="draftBudget" type="number" inputmode="decimal"
                                :disabled="loading"
                                class="form-input min-h-11 w-full rounded-xl !pl-10 text-sm font-bold tabular-nums" />
                        </div>
                    </template>
                </Field>
            </div>

            <div>
                <p class="mb-2 text-sm font-semibold text-ink-soft">Banda</p>
                <ul class="space-y-2">
                    <li v-for="band in bands" :key="band.id">
                        <button type="button" :disabled="loading"
                            class="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 text-left text-sm transition-colors disabled:opacity-50"
                            :class="band.id === currentBandId
                                ? 'border-action-solid bg-action/10 font-bold text-action-strong'
                                : 'border-line text-ink-soft hover:bg-surface-hover'"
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
                <Button variant="outline" block :disabled="loading" @click="emit('view-transactions')">
                    <template #leading>
                        <v-icon name="oi-eye" scale="0.9" aria-hidden="true" />
                    </template>
                    Ver movimientos
                </Button>
                <Button block :disabled="loading || !isDirty" :loading="loading"
                    @click="emit('save', { name: draftName, budget: draftBudget })">
                    {{ loading ? 'Guardando…' : 'Guardar cambios' }}
                </Button>
            </div>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import Button from '@/components/Button.vue';
import Field from '@/components/Field.vue';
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
