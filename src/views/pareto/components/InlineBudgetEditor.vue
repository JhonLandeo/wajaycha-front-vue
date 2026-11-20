<template>
    <div class="space-y-2">
        <input v-model="name" :aria-label="`Nombre de ${isYearly ? 'sobre anual' : 'categoría'}`"
            class="text-sm font-semibold w-full bg-surface border-2 border-action/20 rounded-lg px-2 py-1 text-ink focus:border-action outline-none shadow-sm transition-all"
            placeholder="Nombre de categoría" @keyup.enter="$emit('save')" :disabled="loading" />
        <div class="flex items-center gap-2">
            <div class="relative flex-1 max-w-[160px]">
                <span class="absolute left-2 top-1/2 -translate-y-1/2 text-ink-faint text-2xs font-bold">S/</span>
                <input v-model.number="budget" type="number"
                    :aria-label="isYearly ? 'Presupuesto anual' : 'Presupuesto mensual'"
                    class="text-2xs w-full bg-surface border-2 border-action/20 rounded-lg pl-6 pr-12 py-1 text-ink focus:border-action outline-none shadow-sm transition-all font-bold"
                    @keyup.enter="$emit('save')" :disabled="loading" />
                <span
                    class="absolute right-2 top-1/2 -translate-y-1/2 text-2xs font-bold uppercase tracking-wider text-ink-faint">
                    {{ isYearly ? 'al año' : 'al mes' }}
                </span>
            </div>
            <div class="flex items-center gap-1">
                <IconButton
                    size="sm"
                    icon="ri-checkbox-circle-line"
                    label="Guardar"
                    variant="soft"
                    :loading="loading"
                    @mousedown.stop
                    @click="$emit('save')" />
                <IconButton
                    size="sm"
                    icon="hi-plus"
                    label="Cancelar"
                    variant="danger"
                    class="rotate-45"
                    :disabled="loading"
                    @mousedown.stop
                    @click="$emit('cancel')" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import IconButton from '@/components/IconButton.vue';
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
