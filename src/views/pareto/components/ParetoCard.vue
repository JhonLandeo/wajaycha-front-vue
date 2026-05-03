<template>
    <div
        class="bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 p-6 border border-gray-100 dark:border-gray-700 group flex flex-col h-full">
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

        <div class="flex-1 flex flex-col">
            <button
                class="flex items-center gap-2 text-sm text-primary hover:text-primary-hover font-medium w-full py-2 px-3 bg-primary/5 hover:bg-primary/10 rounded-lg transition-all duration-300 border border-transparent hover:border-primary/20 mb-3"
                @click="expanded = !expanded">
                <v-icon :name="expanded ? 'hi-chevron-down' : 'hi-chevron-right'" scale="0.95" />
                <span>{{ categories.length }} categorías asociadas</span>
            </button>

            <div v-show="expanded" class="flex-1 flex flex-col min-h-[100px]">
                <draggable v-model="localCategories" group="categories" item-key="id"
                    class="flex-1 space-y-2" ghost-class="opacity-50"
                    drag-class="rotate-2" @change="onDragChange">
                    <template #item="{ element }">
                        <div
                            class="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-100 dark:border-gray-600 cursor-move hover:bg-white dark:hover:bg-gray-700 hover:shadow-sm transition-all group/item">
                            <div class="flex items-center gap-3 flex-1">
                                <v-icon name="hi-menu" scale="0.8"
                                    class="text-gray-400 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                                <div class="flex-1">
                                    <template v-if="editingId === element.id">
                                        <div class="space-y-2">
                                            <input v-model="editingName"
                                                class="text-sm font-semibold w-full bg-white dark:bg-gray-800 border-2 border-primary/20 rounded-lg px-2 py-1 focus:border-primary outline-none shadow-sm transition-all"
                                                placeholder="Nombre de categoría" @keyup.enter="saveInline(element)"
                                                :disabled="loadingInline" />
                                            <div class="flex items-center gap-2">
                                                <div class="relative flex-1 max-w-[140px]">
                                                    <span
                                                        class="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-bold">S/</span>
                                                    <input v-model.number="editingBudget" type="number"
                                                        class="text-[11px] w-full bg-white dark:bg-gray-800 border-2 border-primary/20 rounded-lg pl-6 pr-2 py-1 focus:border-primary outline-none shadow-sm transition-all font-bold"
                                                        @keyup.enter="saveInline(element)" :disabled="loadingInline" />
                                                </div>
                                                <div class="flex items-center gap-1">
                                                    <button @click.stop="saveInline(element)"
                                                        class="p-1.5 bg-green-50 text-green-600 hover:bg-green-100 rounded-md transition-colors disabled:opacity-50"
                                                        title="Guardar" :disabled="loadingInline">
                                                        <v-icon v-if="loadingInline" name="hi-refresh"
                                                            class="animate-spin" scale="0.8" />
                                                        <v-icon v-else name="ri-checkbox-circle-line" scale="0.9" />
                                                    </button>
                                                    <button @click.stop="cancelInline"
                                                        class="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                                                        title="Cancelar" :disabled="loadingInline">
                                                        <v-icon name="hi-plus" scale="0.9" class="rotate-45" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </template>
                                    <template v-else>
                                        <p class="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer hover:text-primary transition-colors"
                                            @click="$emit('edit-category', element)">
                                            {{ element.name }}
                                        </p>
                                        <div class="flex items-center gap-1.5 mt-0.5 cursor-pointer group/budget"
                                            @click.stop="startInline(element)">
                                            <p
                                                class="text-[10px] text-gray-500 uppercase font-bold group-hover/budget:text-primary transition-colors">
                                                {{ formatCurrency(element.monthly_budget) }}
                                            </p>
                                            <v-icon name="fa-edit" scale="0.6"
                                                class="text-gray-300 group-hover/item:text-orange-400 transition-colors" />
                                        </div>
                                    </template>
                                </div>
                            </div>
                            <div class="text-right" v-if="editingId !== element.id">
                                <p class="text-xs font-bold text-primary">
                                    {{ budget > 0 ? ((element.monthly_budget * 100) / budget).toFixed(1) : 0 }}%
                                </p>
                                <p class="text-[10px] text-gray-400">del grupo</p>
                            </div>
                        </div>
                    </template>
                    <template #footer>
                        <div v-if="localCategories.length === 0"
                            class="text-center py-8 text-gray-400 text-xs border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-800/30 mt-2">
                            Arrastra categorías aquí
                        </div>
                    </template>
                </draggable>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import draggable from 'vuedraggable';
import type { IParetoCategory } from '@/interfaces/IPareto';
import CategoryRepository from "@/repositories/CategoryRepository";
import { useToast } from 'vue-toastification';

const props = defineProps<{
    id: number;
    name: string;
    percentage: number;
    actualPercentage: number;
    budget: number;
    spent: number;
    percentageSpent: number;
    categories: IParetoCategory[];
}>();

const emit = defineEmits(['edit', 'category-reassigned', 'edit-category', 'refresh']);

const toast = useToast();
const expanded = ref(true);
const localCategories = ref([...props.categories]);

const editingId = ref<number | null>(null);
const editingName = ref('');
const editingBudget = ref(0);
const loadingInline = ref(false);

const startInline = (category: IParetoCategory) => {
    editingId.value = category.id;
    editingName.value = category.name;
    editingBudget.value = category.monthly_budget;
};

const cancelInline = () => {
    editingId.value = null;
};

const saveInline = async (category: IParetoCategory) => {
    if (loadingInline.value) return;

    loadingInline.value = true;
    try {
        await CategoryRepository.update(category.id, {
            name: editingName.value,
            monthly_budget: editingBudget.value,
            type: category.type,
            pareto_classification_id: props.id
        });
        toast.success("Categoría actualizada");
        editingId.value = null;
        emit('refresh');
    } catch (error) {
        console.error("Error updating category inline:", error);
        toast.error("Error al actualizar la categoría");
    } finally {
        loadingInline.value = false;
    }
};

watch(() => props.categories, (newVal) => {
    localCategories.value = [...newVal];
}, { deep: true });

const onDragChange = (evt: any) => {
    if (evt.added) {
        emit('category-reassigned', {
            categoryId: evt.added.element.id,
            newParetoId: props.id
        });
    }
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
