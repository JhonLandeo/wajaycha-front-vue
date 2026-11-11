<!--
    Las tres pantallas de compras como pestañas.

    Son enlaces y no botones que cambian un estado local: cada pantalla tiene su
    URL, asi que "atras" y recargar vuelven a donde el usuario estaba.
    `aria-current="page"` lo pone el propio router-link sobre la ruta activa.
-->
<template>
    <nav aria-label="Secciones de compras"
        class="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-neutral-700">
        <router-link v-for="tab in tabs" :key="tab.name" :to="{ name: tab.name }" exact-active-class="is-active"
            class="tab-link -mb-px inline-flex min-h-[44px] items-center whitespace-nowrap border-b-2 border-transparent px-4 text-sm font-semibold text-gray-500 transition-colors hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100">
            {{ tab.label }}
        </router-link>
    </nav>
</template>

<script lang="ts" setup>
const tabs = [
    { name: 'shopping-today', label: 'Hoy' },
    { name: 'shopping', label: 'Plan' },
    { name: 'shopping-menu', label: 'Menú' },
    { name: 'shopping-pantry', label: 'Despensa' },
    { name: 'shopping-habits', label: 'Hábitos' },
    { name: 'shopping-recipes', label: 'Recetas' }
];
</script>

<style scoped>
.tab-link.is-active {
    @apply border-primaryDeep text-primaryDeep dark:border-primary dark:text-primary;
}
</style>
