<!--
    El editor inline de una categoría dentro de una ParetoCard.

    Extraído porque la tarjeta ahora dibuja dos listas —ritmo mensual y sobres
    anuales— y el mismo editor aparece en las dos. Duplicar el markup dejaría dos
    formularios que hay que acordarse de cambiar juntos.

    Escribe sobre `monthly_budget`, el monto CRUDO de la categoría, nunca el
    escalado a la ventana del filtro. `period` no se edita acá: solo cambia la
    etiqueta, para que quien corrige un sobre vea que está tocando un monto anual y
    no el del mes. Cambiar el periodo es trabajo del modal completo.
-->
<template>
    <div class="space-y-2">
        <input v-model="name" :aria-label="`Nombre de ${isYearly ? 'sobre anual' : 'categoría'}`"
            class="text-sm font-semibold w-full bg-white dark:bg-neutral-800 border-2 border-primary/20 rounded-lg px-2 py-1 focus:border-primary outline-none shadow-sm transition-all"
            placeholder="Nombre de categoría" @keyup.enter="$emit('save')" :disabled="loading" />
        <div class="flex items-center gap-2">
            <div class="relative flex-1 max-w-[160px]">
                <span class="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-bold">S/</span>
                <input v-model.number="budget" type="number"
                    :aria-label="isYearly ? 'Presupuesto anual' : 'Presupuesto mensual'"
                    class="text-[11px] w-full bg-white dark:bg-neutral-800 border-2 border-primary/20 rounded-lg pl-6 pr-12 py-1 focus:border-primary outline-none shadow-sm transition-all font-bold"
                    @keyup.enter="$emit('save')" :disabled="loading" />
                <span
                    class="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    {{ isYearly ? 'al año' : 'al mes' }}
                </span>
            </div>
            <div class="flex items-center gap-1">
                <button @click.stop="$emit('save')"
                    class="p-1.5 bg-green-50 text-green-600 hover:bg-green-100 rounded-md transition-colors disabled:opacity-50"
                    title="Guardar" aria-label="Guardar" :disabled="loading">
                    <v-icon v-if="loading" name="hi-refresh" class="animate-spin" scale="0.8" />
                    <v-icon v-else name="ri-checkbox-circle-line" scale="0.9" />
                </button>
                <button @click.stop="$emit('cancel')"
                    class="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors" title="Cancelar"
                    aria-label="Cancelar" :disabled="loading">
                    <v-icon name="hi-plus" scale="0.9" class="rotate-45" />
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { BudgetPeriod } from '@/interfaces/ICategory';

const props = defineProps<{
    loading: boolean;
    period: BudgetPeriod;
}>();

defineEmits(['save', 'cancel']);

const name = defineModel<string>('name', { required: true });
const budget = defineModel<number>('budget', { required: true });

const isYearly = computed(() => props.period === 'yearly');
</script>
