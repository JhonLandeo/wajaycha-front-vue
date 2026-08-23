<template>
    <!--
        `py-2.5` en cada enlace, sin margen negativo.

        Medido a 360 px, estos enlaces eran de 60x21. El mínimo de WCAG 2.2 AA
        (2.5.8) son 24x24 y Apple recomienda 44x44 — con un dedo, 21 px de alto
        es apuntar. Y este componente está en las siete pantallas privadas, así
        que era el mismo blanco imposible en todas.

        Antes el padding venía con un `-my-2.5` que devolvía la altura al
        layout, para no engordar la barra. Eso dejaba una caja de 42 px dentro
        de uná de 23, y en cuanto el `<nav>` pasó a ser contenedor de scroll
        —`overflow-x-auto`, que en CSS vuelve `auto` también al otro eje— el
        desborde vertical se dibujaba como una barra de scroll: dos flechitas
        al final de las migas que no eran ningún control.

        Ahora la altura del enlace ES la altura de la barra, y el aire lo pone
        el contenedor con menos padding propio. Mismo alto de barra, área
        tocable real, sin caja que desborde.
    -->
    <nav class="flex min-w-0 overflow-x-auto text-gray-700 dark:text-neutral-300" aria-label="Breadcrumb">
        <ol class="inline-flex items-center space-x-1 md:space-x-3 whitespace-nowrap">
            <li class="inline-flex items-center">
                <router-link to="/dashboard"
                    class="inline-flex items-center py-2.5 text-sm font-medium text-gray-700 dark:text-neutral-300 hover:text-primaryDeep dark:hover:text-primary transition-colors">
                    <v-icon name="hi-home" class="mr-2" scale="0.9" />
                    Inicio
                </router-link>
            </li>
            <li v-for="(crumb, index) in breadcrumbs" :key="index">
                <div class="flex items-center">
                    <v-icon name="hi-chevron-right" class="w-5 h-5 text-gray-400 dark:text-neutral-500" />
                    <router-link :to="crumb.path"
                        class="ml-1 py-2.5 text-sm font-medium text-gray-700 dark:text-neutral-300 hover:text-primaryDeep dark:hover:text-primary md:ml-2 transition-colors"
                        v-if="index < breadcrumbs.length - 1">
                        {{ crumb.label }}
                    </router-link>
                    <span v-else class="ml-1 text-sm font-semibold text-gray-500 dark:text-neutral-400 md:ml-2">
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
