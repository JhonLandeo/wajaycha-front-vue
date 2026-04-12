<template>
    <ModalDialog @close="$emit('update:modelValue', false)" :title="`Categorías de ${paretoName}`" size="md"
        :loading="loading">
        <template #body>
            <div class="space-y-4">
                <div v-if="categories.length > 0" class="divide-y divide-gray-100 dark:divide-gray-700">
                    <div v-for="category in categories" :key="category.id"
                        class="py-3 flex items-center gap-3 text-gray-700 dark:text-gray-300">
                        <div class="w-2 h-2 rounded-full bg-primary"></div>
                        {{ category.name }}
                        <span v-if="category.categorization_rules_count > 0" class="text-xs text-gray-400">
                            ({{ category.categorization_rules_count }} reglas)
                        </span>
                    </div>
                </div>
                <div v-else-if="!loading" class="text-center py-8 text-gray-500">
                    No hay categorías asociadas a esta clasificación.
                </div>
            </div>
        </template>
    </ModalDialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import ModalDialog from '@/components/ModalDialog.vue';
import ParetoClassificationRepository from '@/repositories/ParetoClassificationRepository';

const props = defineProps<{
    modelValue: boolean;
    paretoName: string;
    paretoId: number;
}>();

const emit = defineEmits(['update:modelValue']);

const categories = ref<any[]>([]);
const loading = ref(false);

const fetchCategories = async () => {
    if (!props.paretoId) return;
    loading.value = true;
    categories.value = [];
    try {
        const response = await ParetoClassificationRepository.categories(props.paretoId);
        const result = response.data;

        if (Array.isArray(result)) {
            categories.value = result;
        } else if (result && Array.isArray(result.data)) {
            categories.value = result.data;
        } else {
            console.warn('Unexpected response structure for categories:', result);
            categories.value = [];
        }
    } catch (error) {
        console.error('Error fetching categories:', error);
    } finally {
        loading.value = false;
    }
};

watch(() => props.modelValue, (val) => {
    if (val) {
        fetchCategories();
    }
});

watch(() => props.paretoId, () => {
    if (props.modelValue) {
        fetchCategories();
    }
});

onMounted(() => {
    if (props.modelValue) {
        fetchCategories();
    }
});
</script>
