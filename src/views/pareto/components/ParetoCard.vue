<template>
    <div
        class="bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 p-6 border border-gray-100 dark:border-gray-700 group">
        <div class="flex justify-between items-start mb-4">
            <div class="flex-1">
                <h3
                    class="text-lg font-bold text-gray-900 dark:text-gray-100 group-hover:text-primary transition-colors">
                    {{ name }}
                </h3>
                <div class="flex flex-wrap gap-2 mt-2">
                    <span
                        class="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-100 dark:border-blue-800"
                        title="Tu meta establecida">
                        Meta: {{ percentage }}%
                    </span>
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-md border" :class="percentageDiffClass"
                        :title="`Porcentaje real basado en tus categorías: ${actualPercentage}%`">
                        Configurado: {{ actualPercentage }}%
                    </span>
                </div>
            </div>
            <div class="flex gap-2">
                <button
                    class="px-3 py-1.5 bg-gray-50 dark:bg-gray-700/50 hover:bg-primary hover:text-white dark:hover:bg-primary rounded-lg transition-all duration-300 text-gray-500 flex items-center gap-1.5 text-sm font-medium border border-gray-100 dark:border-gray-600 hover:border-primary shadow-sm"
                    title="Editar" @click.stop="$emit('edit')">
                    <v-icon fill="orange" name="fa-edit" />
                </button>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-4 mb-6">
            <div>
                <p class="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 font-semibold">
                    Presupuesto</p>
                <p class="text-lg font-bold text-gray-900 dark:text-gray-100">{{ formatCurrency(budget) }}</p>
            </div>
            <div>
                <p class="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 font-semibold">Gastado
                </p>
                <p class="text-lg font-bold" :class="spent > budget ? 'text-red-600' : 'text-green-600'">
                    {{ formatCurrency(spent) }}
                </p>
            </div>
        </div>

        <div class="mb-5">
            <div class="flex justify-between items-end mb-2">
                <span class="text-sm font-medium text-gray-500 dark:text-gray-400">Progreso</span>
                <span class="text-sm font-bold"
                    :class="spent > budget ? 'text-red-500' : 'text-gray-900 dark:text-gray-100'">
                    {{ percentageSpent }}%
                </span>
            </div>
            <div class="w-full bg-gray-200 dark:bg-gray-700/80 rounded-full h-2.5 overflow-hidden shadow-inner">
                <div class="h-full transition-all duration-700 ease-out" :class="progressColor"
                    :style="{ width: `${Math.min(percentageSpent, 100)}%` }"></div>
            </div>
        </div>

        <div class="flex items-center gap-2 text-sm text-primary hover:text-primary-hover font-medium cursor-pointer py-2 px-3 bg-primary/5 hover:bg-primary/10 rounded-lg transition-all duration-300 border border-transparent hover:border-primary/20"
            @click.stop="$emit('view-categories')">
            <v-icon name="hi-solid-collection" scale="0.95" />
            <span>{{ categoryCount }} categorías asociadas</span>
            <v-icon name="hi-solid-chevron-right" scale="0.8" class="ml-auto opacity-50" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    name: string;
    percentage: number;
    actualPercentage: number;
    budget: number;
    spent: number;
    percentageSpent: number;
    categoryCount: number;
}>();

const emit = defineEmits(['view-categories', 'edit']);

const handleViewCategories = () => {
    emit('view-categories');
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
};

const progressColor = computed(() => {
    if (props.percentageSpent >= 100) return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]';
    if (props.percentageSpent >= 80) return 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.3)]';
    return 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.3)]';
});

const percentageDiffClass = computed(() => {
    const diff = Math.abs(props.actualPercentage - props.percentage);
    if (diff <= 2) return 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 border-green-100 dark:border-green-800';
    if (diff <= 5) return 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400 border-yellow-100 dark:border-yellow-800';
    return 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 border-red-100 dark:border-red-800';
});
</script>
