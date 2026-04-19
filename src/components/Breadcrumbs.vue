<template>
    <nav class="flex px-5 py-3 text-gray-700 bg-white border-b border-gray-200" aria-label="Breadcrumb">
        <ol class="inline-flex items-center space-x-1 md:space-x-3">
            <li class="inline-flex items-center">
                <router-link to="/dashboard"
                    class="inline-flex items-center text-sm font-medium text-gray-700 hover:text-primary transition-colors">
                    <v-icon name="hi-home" class="mr-2" scale="0.9" />
                    Inicio
                </router-link>
            </li>
            <li v-for="(crumb, index) in breadcrumbs" :key="index">
                <div class="flex items-center">
                    <v-icon name="hi-chevron-right" class="w-5 h-5 text-gray-400" />
                    <router-link :to="crumb.path"
                        class="ml-1 text-sm font-medium text-gray-700 hover:text-primary md:ml-2 transition-colors"
                        v-if="index < breadcrumbs.length - 1">
                        {{ crumb.label }}
                    </router-link>
                    <span v-else class="ml-1 text-sm font-semibold text-gray-500 md:ml-2">
                        {{ crumb.label }}
                    </span>
                </div>
            </li>
        </ol>
    </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const breadcrumbs = computed(() => {
    const matched = route.matched;
    const crumbs = matched
        .filter(record => record.meta && record.meta.breadcrumb)
        .map(record => ({
            label: record.meta.breadcrumb as string,
            path: record.path
        }));

    // Prevent duplicate Dashboard if we are on dashboard
    if (crumbs.length > 0 && crumbs[0].label === 'Dashboard' && route.name === 'dashboard') {
        return [];
    }

    return crumbs;
});
</script>

<style scoped></style>
